import { parseServerEnv } from "@nachee/config";
import {
	type CreateEnquiryInput,
	createEnquirySchema,
	updateEnquiryAdminSchema,
} from "@nachee/contracts";
import {
	auditLogs,
	createQueryDb,
	desc,
	enquiries,
	eq,
	outboxEvents,
	serviceCategories,
	siteSettings,
} from "@nachee/database";
import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	NotFoundException,
	Param,
	Patch,
	Post,
	Req,
	UseGuards,
} from "@nestjs/common";
import {
	ApiCookieAuth,
	ApiOperation,
	ApiResponse,
	ApiTags,
} from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import {
	AuthGuard,
	PermissionsGuard,
	RequireAdminMfa,
	RequirePermissions,
} from "../auth/auth.guards.js";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { TurnstileService } from "../common/turnstile.service.js";
import { ZodValidationPipe } from "../common/zod-validation.pipe.js";

/**
 * Formats an explicit click-to-WhatsApp handoff URL (FR-17).
 * Never fires any message automatically; only includes user-approved event context.
 */
export function buildWhatsAppHandoffUrl(params: {
	contactPhone: string;
	categoryName: string;
	fullName: string;
	eventDateText?: string | null;
	contextSlug?: string | null;
}): string {
	const digits = params.contactPhone.replace(/[^\d]/g, "");
	const parts = [
		`Hello Nachee Events, my name is ${params.fullName}.`,
		`I just submitted a consultation enquiry for ${params.categoryName}.`,
	];
	if (params.eventDateText) {
		parts.push(`Preferred date: ${params.eventDateText}.`);
	}
	if (params.contextSlug) {
		parts.push(`Reference: ${params.contextSlug}.`);
	}
	return `https://wa.me/${digits}?text=${encodeURIComponent(parts.join(" "))}`;
}

@ApiTags("Enquiries & Consult")
@Controller()
export class EnquiriesController {
	constructor(private readonly turnstile: TurnstileService) {}

	private getDb() {
		const env = parseServerEnv();
		return createQueryDb({
			url: env.DATABASE_URL,
			driver: env.DATABASE_DRIVER,
		});
	}

	@Post("enquiries")
	@HttpCode(HttpStatus.CREATED)
	@Throttle({ default: { limit: 10, ttl: 60_000 } })
	@ApiOperation({
		operationId: "createGuestEnquiry",
		summary:
			"Submit a guest consultation or event enquiry (no account required) and return explicit WhatsApp handoff context",
		description:
			"Validates guest input, persists the enquiry and an acknowledgement outbox event, and returns a prefilled WhatsApp handoff URL for explicit user click. Never sends messages automatically.",
	})
	@ApiResponse({
		status: 201,
		description: "Enquiry saved with explicit WhatsApp handoff URL",
	})
	async createEnquiry(
		@Body(new ZodValidationPipe(createEnquirySchema)) body: CreateEnquiryInput,
		@Req() req: Request,
	) {
		if (body.turnstileToken) {
			await this.turnstile.verify(body.turnstileToken, req.ip);
		}

		const db = this.getDb();
		const [created] = await db
			.insert(enquiries)
			.values({
				fullName: body.fullName,
				email: body.email,
				phone: body.phone,
				categorySlug: body.categorySlug,
				contextType: body.contextType,
				contextSlug: body.contextSlug ?? null,
				eventDateText: body.eventDateText ?? null,
				guestCountText: body.guestCountText ?? null,
				notes: body.notes,
				status: "new",
			})
			.returning();

		if (created) {
			await db.insert(outboxEvents).values({
				eventType: "enquiry.created",
				aggregateType: "enquiry",
				aggregateId: created.id,
				payloadJson: {
					categorySlug: created.categorySlug,
					contextType: created.contextType,
				},
				status: "pending",
			});
		}

		const [settings] = await db
			.select()
			.from(siteSettings)
			.where(eq(siteSettings.key, "default"));
		const [cat] = await db
			.select()
			.from(serviceCategories)
			.where(eq(serviceCategories.slug, body.categorySlug));

		const contactPhone = settings?.contactPhone ?? "+234185238828";
		const whatsappVerified = settings?.whatsappVerified ?? false;
		const categoryName = cat?.name ?? body.categorySlug;

		const whatsappUrl = buildWhatsAppHandoffUrl({
			contactPhone,
			categoryName,
			fullName: body.fullName,
			eventDateText: body.eventDateText,
			contextSlug: body.contextSlug,
		});

		return {
			enquiry: created,
			handoff: {
				contactPhone,
				whatsappVerified,
				whatsappUrl,
				automaticSend: false,
			},
		};
	}

	@Get("admin/enquiries")
	@ApiCookieAuth("nachee.session_token")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("enquiries.read")
	@ApiOperation({
		operationId: "adminListEnquiries",
		summary: "List guest consultation enquiries for staff follow-up",
	})
	async listEnquiries() {
		const db = this.getDb();
		const rows = await db
			.select()
			.from(enquiries)
			.orderBy(desc(enquiries.createdAt));
		return { enquiries: rows };
	}

	@Patch("admin/enquiries/:id")
	@ApiCookieAuth("nachee.session_token")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("enquiries.write")
	@ApiOperation({
		operationId: "adminUpdateEnquiry",
		summary: "Update consultation enquiry status and staff notes (audited)",
	})
	async updateEnquiry(
		@Param("id") id: string,
		@Body(new ZodValidationPipe(updateEnquiryAdminSchema))
		body: { status?: string; staffNotes?: string | null },
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const [updated] = await db
			.update(enquiries)
			.set({
				...(body.status ? { status: body.status } : {}),
				...(body.staffNotes !== undefined
					? { staffNotes: body.staffNotes }
					: {}),
				updatedAt: new Date(),
			})
			.where(eq(enquiries.id, id))
			.returning();

		if (!updated) throw new NotFoundException(`Enquiry '${id}' not found`);

		await db.insert(auditLogs).values({
			actorUserId: req.principal?.userId ?? null,
			actorRole: req.principal?.roles.join(",") ?? "unknown",
			action: "enquiry.updated",
			targetType: "enquiry",
			targetId: id,
			requestId:
				(req as Request & { requestId?: string }).requestId ?? "unknown",
			result: "success",
			redactedChanges: { status: updated.status },
		});

		return { enquiry: updated };
	}
}
