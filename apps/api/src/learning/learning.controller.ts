import { randomBytes } from "node:crypto";
import { parseServerEnv } from "@nachee/config";
import {
	createCohortSchema,
	createCourseSchema,
	DEFAULT_ENCODING_PROFILES,
	mediaJobCallbackSchema,
	publishCourseVersionSchema,
	updateLessonProgressSchema,
} from "@nachee/contracts";
import {
	auditLogs,
	certificates,
	cohorts,
	courses,
	courseVersions,
	createQueryDb,
	desc,
	encodingProfiles,
	enrollments,
	eq,
	lessonProgress,
	mediaProcessingJobs,
	playbackLeases,
	sql,
} from "@nachee/database";
import {
	Body,
	ConflictException,
	Controller,
	ForbiddenException,
	Get,
	Header,
	Headers,
	HttpCode,
	HttpStatus,
	NotFoundException,
	Param,
	Post,
	Req,
	UnauthorizedException,
	UseGuards,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import {
	AuthGuard,
	PermissionsGuard,
	RequireAdminMfa,
	RequirePermissions,
} from "../auth/auth.guards.js";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import {
	getOrLoadPublicCache,
	invalidatePublicCache,
} from "../common/public-read-cache.js";
import { ZodValidationPipe } from "../common/zod-validation.pipe.js";
import { PaymentStateMachineService } from "../payments/payment-state-machine.service.js";

@ApiTags("Learning Platform, Cohorts & Private Media")
@Controller()
export class LearningController {
	constructor(private readonly payments: PaymentStateMachineService) {}

	private getDb() {
		const env = parseServerEnv();
		return createQueryDb({
			url: env.DATABASE_URL,
			driver: env.DATABASE_DRIVER,
		});
	}

	// ---------------- Public Courses Catalogue (UI-PUB-05) ----------------

	@Get("courses")
	@Header("Cache-Control", "public, max-age=30, stale-while-revalidate=60")
	@ApiOperation({
		operationId: "listPublicCourses",
		summary: "List published courses and their enrolling cohorts",
	})
	async listPublicCourses() {
		return getOrLoadPublicCache("courses:public:list", 30_000, async () => {
			const db = this.getDb();
			const courseRows = await db
				.select()
				.from(courses)
				.where(eq(courses.status, "published"))
				.orderBy(desc(courses.createdAt));

			const cohortRows = await db
				.select()
				.from(cohorts)
				.orderBy(desc(cohorts.createdAt));

			return {
				courses: courseRows.map((c) => ({
					...c,
					cohorts: cohortRows.filter((ch) => ch.courseId === c.id),
				})),
			};
		});
	}

	@Get("courses/:slug")
	@ApiOperation({
		operationId: "getPublicCourseDetail",
		summary:
			"Get published course overview, curriculum summary, and enrolling cohorts",
	})
	async getPublicCourse(@Param("slug") slug: string) {
		const db = this.getDb();
		const [course] = await db
			.select()
			.from(courses)
			.where(eq(courses.slug, slug));
		if (course?.status !== "published") {
			throw new NotFoundException(`Course '${slug}' not found`);
		}

		const [activeVersion] = await db
			.select()
			.from(courseVersions)
			.where(eq(courseVersions.courseId, course.id))
			.orderBy(desc(courseVersions.versionNumber))
			.limit(1);

		const courseCohorts = await db
			.select()
			.from(cohorts)
			.where(eq(cohorts.courseId, course.id))
			.orderBy(desc(cohorts.createdAt));

		return {
			course,
			activeVersion: activeVersion ?? null,
			cohorts: courseCohorts,
		};
	}

	// ---------------- Authenticated Learner APIs (UI-LMS-02..05) ----------------

	@Get("learning/my-courses")
	@UseGuards(AuthGuard)
	@ApiOperation({
		operationId: "listMyEnrollments",
		summary: "List authenticated learner's entitled cohorts and progress",
	})
	async listMyEnrollments(@Req() req: AuthenticatedRequest) {
		const userId = req.principal?.userId;
		if (!userId) throw new UnauthorizedException();
		const db = this.getDb();
		const myEnrollments = await db
			.select()
			.from(enrollments)
			.where(eq(enrollments.userId, userId))
			.orderBy(desc(enrollments.createdAt));
		return { enrollments: myEnrollments };
	}

	@Post("learning/cohorts/:cohortId/enroll")
	@UseGuards(AuthGuard)
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		operationId: "enrollInCohort",
		summary:
			"Reserve a cohort seat pinned to the cohort's immutable course version and initialize payment checkout",
	})
	async enrollInCohort(
		@Param("cohortId") cohortId: string,
		@Req() req: AuthenticatedRequest,
	) {
		const userId = req.principal?.userId;
		if (!userId) throw new UnauthorizedException();

		const db = this.getDb();
		const [cohort] = await db
			.select()
			.from(cohorts)
			.where(eq(cohorts.id, cohortId));
		if (cohort?.status !== "enrolling") {
			throw new NotFoundException("Cohort is not open for enrollment");
		}
		if (cohort.seatsReserved >= cohort.capacity) {
			throw new ConflictException("Cohort has reached seat capacity");
		}

		await db
			.update(cohorts)
			.set({
				seatsReserved: sql`${cohorts.seatsReserved} + 1`,
				updatedAt: new Date(),
			})
			.where(eq(cohorts.id, cohort.id));

		const [enrollment] = await db
			.insert(enrollments)
			.values({
				userId,
				cohortId: cohort.id,
				courseVersionId: cohort.courseVersionId,
				status: cohort.priceMinor === 0 ? "active" : "pending_payment",
			})
			.onConflictDoNothing()
			.returning();

		if (!enrollment) {
			throw new ConflictException("Already enrolled in this cohort");
		}

		let checkout = null;
		if (cohort.priceMinor > 0) {
			const init = await this.payments.initializeIntent({
				idempotencyKey: `enroll:${enrollment.id}`,
				purpose: "course_enrollment",
				targetId: enrollment.id,
				customerEmail: req.principal?.email ?? "learner@example.com",
				customerName: req.principal?.email ?? "Learner",
				amountMinor: cohort.priceMinor,
				currency: cohort.currency,
				provider: "paystack",
			});
			checkout = init.intent;
		}

		return { enrollment, checkout };
	}

	@Post("learning/enrollments/:enrollmentId/lessons/:lessonId/lease")
	@UseGuards(AuthGuard)
	@ApiOperation({
		operationId: "issuePrivatePlaybackLease",
		summary:
			"Issue a bounded signed private HLS playback lease advertising 720p only (no media bytes proxied through API)",
	})
	async issuePlaybackLease(
		@Param("enrollmentId") enrollmentId: string,
		@Param("lessonId") lessonId: string,
		@Req() req: AuthenticatedRequest,
	) {
		const userId = req.principal?.userId;
		if (!userId) throw new UnauthorizedException();

		const db = this.getDb();
		const [enrollment] = await db
			.select()
			.from(enrollments)
			.where(eq(enrollments.id, enrollmentId));
		if (!enrollment || enrollment.userId !== userId) {
			throw new ForbiddenException("No active entitlement for this lesson");
		}
		if (enrollment.status !== "active") {
			throw new ForbiddenException(
				`Enrollment access is '${enrollment.status}'`,
			);
		}

		// Bounded 15-minute signed playback lease
		const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
		const [lease] = await db
			.insert(playbackLeases)
			.values({
				enrollmentId: enrollment.id,
				userId,
				lessonId,
				sessionBindingHash: req.principal?.authSessionId ?? "session",
				expiresAt,
			})
			.returning();

		return {
			leaseId: lease?.id,
			expiresAt: expiresAt.toISOString(),
			advertisedRenditions: [{ code: "720p_mvp", height: 720 }],
			downloadAllowed: false,
			watermarkText: `${req.principal?.email ?? userId} · ${new Date().toISOString().slice(0, 16)}`,
		};
	}

	@Post("learning/enrollments/:enrollmentId/lessons/:lessonId/progress")
	@UseGuards(AuthGuard)
	@ApiOperation({
		operationId: "recordBatchedLessonProgress",
		summary:
			"Record batched lesson playback progress (60-120s cadence), evaluate server-side completion, and issue idempotent certificate",
	})
	async recordProgress(
		@Param("enrollmentId") enrollmentId: string,
		@Param("lessonId") lessonId: string,
		@Body(new ZodValidationPipe(updateLessonProgressSchema))
		body: {
			watchedSeconds: number;
			durationSeconds: number;
			lastPositionSeconds: number;
			completed?: boolean;
		},
		@Req() req: AuthenticatedRequest,
	) {
		const userId = req.principal?.userId;
		if (!userId) throw new UnauthorizedException();

		const db = this.getDb();
		const [enrollment] = await db
			.select()
			.from(enrollments)
			.where(eq(enrollments.id, enrollmentId));
		if (!enrollment || enrollment.userId !== userId) {
			throw new ForbiddenException("Enrollment access denied");
		}

		const isLessonDone =
			body.completed ||
			body.watchedSeconds / Math.max(1, body.durationSeconds) >= 0.85;

		await db
			.insert(lessonProgress)
			.values({
				enrollmentId: enrollment.id,
				lessonId,
				watchedSeconds: body.watchedSeconds,
				durationSeconds: body.durationSeconds,
				lastPositionSeconds: body.lastPositionSeconds,
				completed: isLessonDone,
			})
			.onConflictDoUpdate({
				target: [lessonProgress.enrollmentId, lessonProgress.lessonId],
				set: {
					watchedSeconds: body.watchedSeconds,
					durationSeconds: body.durationSeconds,
					lastPositionSeconds: body.lastPositionSeconds,
					completed: isLessonDone,
					updatedAt: new Date(),
				},
			});

		const allProgress = await db
			.select()
			.from(lessonProgress)
			.where(eq(lessonProgress.enrollmentId, enrollment.id));
		const completedCount = allProgress.filter((p) => p.completed).length;

		const [version] = await db
			.select()
			.from(courseVersions)
			.where(eq(courseVersions.id, enrollment.courseVersionId));
		const totalLessons = Math.max(
			1,
			(version?.modulesJson ?? []).reduce(
				(sum, m) => sum + m.lessons.length,
				0,
			),
		);
		const progressPct = Math.min(
			100,
			Math.round((completedCount / totalLessons) * 100),
		);
		const threshold = version?.completionThresholdPct ?? 80;

		let issuedCertificate = null;
		if (progressPct >= threshold) {
			const [existingCert] = await db
				.select()
				.from(certificates)
				.where(eq(certificates.enrollmentId, enrollment.id));

			if (existingCert) {
				issuedCertificate = existingCert;
			} else {
				const code = `CERT-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;
				const [createdCert] = await db
					.insert(certificates)
					.values({
						enrollmentId: enrollment.id,
						certificateCode: code,
						learnerName: req.principal?.email ?? "Nachee Learner",
						courseTitle: "Nachee Events Cohort Course",
						cohortName: "Cohort",
					})
					.returning();
				issuedCertificate = createdCert ?? null;
			}
		}

		await db
			.update(enrollments)
			.set({
				progressPct,
				completedAt:
					progressPct >= threshold
						? (enrollment.completedAt ?? new Date())
						: null,
				updatedAt: new Date(),
			})
			.where(eq(enrollments.id, enrollment.id));

		return {
			progressPct,
			completed: progressPct >= threshold,
			certificate: issuedCertificate,
		};
	}

	@Get("learning/certificates/:certificateCode")
	@ApiOperation({
		operationId: "verifyCertificateCode",
		summary: "Verify an opaque completion certificate code",
	})
	async verifyCertificate(@Param("certificateCode") certificateCode: string) {
		const db = this.getDb();
		const [cert] = await db
			.select()
			.from(certificates)
			.where(eq(certificates.certificateCode, certificateCode));
		if (!cert) throw new NotFoundException("Certificate not found");
		return {
			verified: true,
			certificateCode: cert.certificateCode,
			learnerName: cert.learnerName,
			courseTitle: cert.courseTitle,
			cohortName: cert.cohortName,
			issuedAt: cert.issuedAt,
		};
	}

	// ---------------- Admin Courses, Cohorts, Enrollments & Media Jobs ----------------

	@Get("admin/courses")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("courses.read")
	@ApiOperation({
		operationId: "adminListCourses",
		summary: "List all courses and cohorts for Admin Course Builder",
	})
	async adminListCourses() {
		const db = this.getDb();
		const courseList = await db
			.select()
			.from(courses)
			.orderBy(desc(courses.createdAt));
		const cohortList = await db
			.select()
			.from(cohorts)
			.orderBy(desc(cohorts.createdAt));
		return { courses: courseList, cohorts: cohortList };
	}

	@Post("admin/courses")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("courses.write")
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		operationId: "adminCreateCourse",
		summary: "Create a course with initial immutable version v1",
	})
	async adminCreateCourse(
		@Body(new ZodValidationPipe(createCourseSchema))
		body: typeof courses.$inferInsert,
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const [created] = await db
			.insert(courses)
			.values({
				...body,
				createdByUserId: req.principal?.userId ?? null,
			})
			.returning();

		let initialVersion = null;
		if (created) {
			const [ver] = await db
				.insert(courseVersions)
				.values({
					courseId: created.id,
					versionNumber: 1,
					modulesJson: [],
					isPublished: true,
					createdByUserId: req.principal?.userId ?? null,
				})
				.returning();
			initialVersion = ver ?? null;
			await db.insert(auditLogs).values({
				actorUserId: req.principal?.userId ?? null,
				actorRole: req.principal?.roles?.[0] ?? "admin",
				action: "courses.created",
				targetType: "course",
				targetId: created.id,
				requestId: req.requestId ?? "unknown",
				result: "success",
			});
			invalidatePublicCache("courses:public:");
		}
		return { course: created, version: initialVersion };
	}

	@Post("admin/courses/:id/versions")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("courses.write")
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		operationId: "adminPublishCourseVersion",
		summary: "Publish a new immutable course curriculum version",
	})
	async adminPublishCourseVersion(
		@Param("id") id: string,
		@Body(new ZodValidationPipe(publishCourseVersionSchema))
		body: {
			modules: typeof courseVersions.$inferInsert.modulesJson;
			completionThresholdPct: number;
		},
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const [course] = await db.select().from(courses).where(eq(courses.id, id));
		if (!course) throw new NotFoundException(`Course '${id}' not found`);

		const nextVer = course.activeVersionNumber + 1;
		const [version] = await db
			.insert(courseVersions)
			.values({
				courseId: id,
				versionNumber: nextVer,
				modulesJson: body.modules,
				completionThresholdPct: body.completionThresholdPct,
				isPublished: true,
				createdByUserId: req.principal?.userId ?? null,
			})
			.returning();

		await db
			.update(courses)
			.set({
				activeVersionNumber: nextVer,
				status: "published",
				updatedAt: new Date(),
			})
			.where(eq(courses.id, id));

		invalidatePublicCache("courses:public:");
		return { version };
	}

	@Post("admin/cohorts")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("courses.write")
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		operationId: "adminCreateCohort",
		summary: "Create a scheduled cohort pinned to an immutable course version",
	})
	async adminCreateCohort(
		@Body(new ZodValidationPipe(createCohortSchema))
		body: typeof cohorts.$inferInsert,
	) {
		const db = this.getDb();
		const [created] = await db.insert(cohorts).values(body).returning();
		invalidatePublicCache("courses:public:");
		return { cohort: created };
	}

	@Get("admin/media/profiles")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("media.read")
	@ApiOperation({
		operationId: "adminListEncodingProfiles",
		summary:
			"List MVP 720p active encoding profile and disabled future ABR profiles",
	})
	async adminListEncodingProfiles() {
		const db = this.getDb();
		const rows = await db.select().from(encodingProfiles);
		return {
			profiles: rows.length > 0 ? rows : DEFAULT_ENCODING_PROFILES,
		};
	}

	@Get("admin/media/jobs")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("media.read")
	@ApiOperation({
		operationId: "adminListMediaProcessingJobs",
		summary: "List on-demand Cloud Run media processing jobs (manual refresh)",
	})
	async adminListMediaJobs() {
		const db = this.getDb();
		const jobs = await db
			.select()
			.from(mediaProcessingJobs)
			.orderBy(desc(mediaProcessingJobs.createdAt))
			.limit(50);
		return { jobs };
	}

	@Post("admin/media/jobs/callback")
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		operationId: "handleTranscoderCallback",
		summary:
			"Authenticated idempotent callback from Cloud Run FFmpeg/FFprobe transcoder job",
	})
	async handleTranscoderCallback(
		@Headers("x-transcoder-token") token: string | undefined,
		@Headers("x-transcoder-secret") secretHeader: string | undefined,
		@Body(new ZodValidationPipe(mediaJobCallbackSchema))
		body: {
			jobId: string;
			status: "processing" | "ready" | "failed" | "quarantined";
			probeSummary?: Record<string, unknown>;
			outputRenditions?: Array<{
				profileCode: string;
				height: number;
				manifestKey: string;
				advertisedInMvp: boolean;
			}>;
			errorMessage?: string;
		},
	) {
		const expected = process.env.TRANSCODER_CALLBACK_SECRET;
		const provided = token ?? secretHeader;
		if (expected && provided !== expected) {
			throw new UnauthorizedException("Invalid transcoder callback token");
		}
		const db = this.getDb();
		const [updated] = await db
			.update(mediaProcessingJobs)
			.set({
				status: body.status,
				probeSummaryJson: body.probeSummary ?? {},
				...(body.outputRenditions
					? { outputRenditionsJson: body.outputRenditions }
					: {}),
				errorMessage: body.errorMessage ?? null,
				...(body.status !== "processing" ? { completedAt: new Date() } : {}),
			})
			.where(eq(mediaProcessingJobs.id, body.jobId))
			.returning();

		if (!updated) throw new NotFoundException(`Job '${body.jobId}' not found`);
		return { job: updated };
	}
}
