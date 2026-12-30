import { randomBytes } from "node:crypto";
import { parseServerEnv } from "@nachee/config";
import {
	type EventFormField,
	publishEventFormVersionSchema,
	submitEventRegistrationSchema,
	upsertSpecialEventSchema,
	validateEventFormFields,
} from "@nachee/contracts";
import {
	auditLogs,
	createQueryDb,
	desc,
	eq,
	eventFormVersions,
	eventRegistrations,
	outboxEvents,
	specialEvents,
	sql,
} from "@nachee/database";
import {
	BadRequestException,
	Body,
	ConflictException,
	Controller,
	Get,
	Header,
	HttpCode,
	HttpStatus,
	NotFoundException,
	Param,
	Patch,
	Post,
	Req,
	UseGuards,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import {
	AuthGuard,
	PermissionsGuard,
	RequireAdminMfa,
	RequirePermissions,
} from "../auth/auth.guards.js";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { getOrLoadPublicCache } from "../common/public-read-cache.js";
import { ZodValidationPipe } from "../common/zod-validation.pipe.js";
import { PaymentStateMachineService } from "../payments/payment-state-machine.service.js";

const DEFAULT_SYSTEM_FIELDS: EventFormField[] = [
	{
		id: "sys-full-name",
		key: "full_name",
		label: "Full Name",
		type: "short_text",
		required: true,
		systemLocked: true,
		placeholder: "Enter your full name",
	},
	{
		id: "sys-email",
		key: "email",
		label: "Email Address",
		type: "email",
		required: true,
		systemLocked: true,
		placeholder: "you@example.com",
	},
	{
		id: "sys-phone",
		key: "phone",
		label: "Phone / WhatsApp Number",
		type: "phone",
		required: true,
		systemLocked: true,
		placeholder: "+234...",
	},
];

@ApiTags("Special Events & Form Builder")
@Controller()
export class EventsController {
	constructor(private readonly payments: PaymentStateMachineService) {}

	private getDb() {
		const env = parseServerEnv();
		return createQueryDb({
			url: env.DATABASE_URL,
			driver: env.DATABASE_DRIVER,
		});
	}

	// ---------------- Public Events & Account-Free Registration (UI-PUB-06) ----------------

	@Get("events")
	@Header("Cache-Control", "public, max-age=15, stale-while-revalidate=30")
	@ApiOperation({
		operationId: "listPublicSpecialEvents",
		summary:
			"List published special events and trainings (never exposes privateVirtualUrl or guest PII)",
	})
	async listPublicEvents() {
		return getOrLoadPublicCache("events:public:list", 15_000, async () => {
			const db = this.getDb();
			const rows = await db
				.select()
				.from(specialEvents)
				.where(eq(specialEvents.status, "published"))
				.orderBy(desc(specialEvents.createdAt));

			return {
				events: rows.map(({ privateVirtualUrl: _private, ...pub }) => ({
					...pub,
					seatsRemaining: Math.max(0, pub.capacity - pub.seatsReserved),
				})),
			};
		});
	}

	@Get("events/:slug")
	@ApiOperation({
		operationId: "getPublicSpecialEventDetail",
		summary:
			"Get a published special event and its active immutable registration form version",
	})
	async getPublicEvent(@Param("slug") slug: string) {
		const db = this.getDb();
		const [event] = await db
			.select()
			.from(specialEvents)
			.where(eq(specialEvents.slug, slug));

		if (event?.status !== "published") {
			throw new NotFoundException(`Event '${slug}' not found`);
		}

		const [formVersion] = await db
			.select()
			.from(eventFormVersions)
			.where(eq(eventFormVersions.eventId, event.id))
			.orderBy(desc(eventFormVersions.versionNumber))
			.limit(1);

		const { privateVirtualUrl: _private, ...pub } = event;
		return {
			event: {
				...pub,
				seatsRemaining: Math.max(0, pub.capacity - pub.seatsReserved),
			},
			formVersion: formVersion ?? {
				versionNumber: 1,
				fieldsJson: DEFAULT_SYSTEM_FIELDS,
			},
		};
	}

	@Post("events/:slug/register")
	@Throttle({ default: { limit: 15, ttl: 60_000 } })
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		operationId: "registerForSpecialEvent",
		summary:
			"Account-free guest registration for a free or paid special event linked to an immutable form version",
	})
	async registerGuest(
		@Param("slug") slug: string,
		@Body(new ZodValidationPipe(submitEventRegistrationSchema))
		body: {
			formVersionNumber: number;
			guestName: string;
			guestEmail: string;
			guestPhone: string;
			answers: Record<string, unknown>;
			provider?: "paystack" | "flutterwave";
		},
	) {
		const db = this.getDb();
		const [event] = await db
			.select()
			.from(specialEvents)
			.where(eq(specialEvents.slug, slug));
		if (event?.status !== "published") {
			throw new NotFoundException(
				`Event '${slug}' is not open for registration`,
			);
		}

		if (event.seatsReserved >= event.capacity) {
			throw new ConflictException("This event has reached full capacity.");
		}

		const [activeForm] = await db
			.select()
			.from(eventFormVersions)
			.where(eq(eventFormVersions.eventId, event.id))
			.orderBy(desc(eventFormVersions.versionNumber))
			.limit(1);

		if (!activeForm) {
			throw new BadRequestException(
				"Event registration form is not published.",
			);
		}

		const ticketCode = `TKT-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString("hex").toUpperCase()}`;

		// Atomic capacity increment guard
		const updatedSeats = await db
			.update(specialEvents)
			.set({
				seatsReserved: sql`${specialEvents.seatsReserved} + 1`,
				updatedAt: new Date(),
			})
			.where(eq(specialEvents.id, event.id))
			.returning();

		const reservedRow = updatedSeats[0];
		if (!reservedRow || reservedRow.seatsReserved > reservedRow.capacity) {
			throw new ConflictException("No seats remaining for this event.");
		}

		const initialStatus = event.isFree ? "confirmed" : "pending_payment";
		let checkout: { reference: string; checkoutUrl?: string | null } | null =
			null;

		if (!event.isFree && event.priceMinor > 0) {
			const init = await this.payments.initializeIntent({
				idempotencyKey: `evt:${event.id}:${body.guestEmail.toLowerCase()}:${ticketCode}`,
				purpose: "event_registration",
				targetId: ticketCode,
				customerEmail: body.guestEmail,
				customerName: body.guestName,
				amountMinor: event.priceMinor,
				currency: event.currency,
				provider: body.provider ?? "paystack",
			});
			checkout = {
				reference: init.intent?.reference ?? ticketCode,
				checkoutUrl: init.intent?.providerCheckoutUrl,
			};
		}

		const [registration] = await db
			.insert(eventRegistrations)
			.values({
				eventId: event.id,
				formVersionId: activeForm.id,
				ticketCode,
				guestName: body.guestName,
				guestEmail: body.guestEmail,
				guestPhone: body.guestPhone,
				answersJson: body.answers,
				status: initialStatus,
				paymentIntentId: checkout?.reference ?? null,
			})
			.returning();

		await db.insert(outboxEvents).values({
			aggregateType: "event_registration",
			aggregateId: registration?.id ?? ticketCode,
			eventType: event.isFree
				? "event.registration.confirmed"
				: "event.registration.pending_payment",
			payloadJson: {
				eventId: event.id,
				ticketCode,
				guestEmail: body.guestEmail,
				guestName: body.guestName,
				isFree: event.isFree,
			},
		});

		return {
			registration,
			ticketCode,
			isFree: event.isFree,
			checkout,
			// Private virtual meeting URL ONLY returned when confirmed!
			privateVirtualUrl:
				initialStatus === "confirmed" ? event.privateVirtualUrl : null,
		};
	}

	@Get("events/tickets/:ticketCode")
	@ApiOperation({
		operationId: "getEventTicketStatus",
		summary:
			"Authorized ticket status lookup; returns privateVirtualUrl only when registration is confirmed",
	})
	async getTicketStatus(@Param("ticketCode") ticketCode: string) {
		const db = this.getDb();
		const [reg] = await db
			.select()
			.from(eventRegistrations)
			.where(eq(eventRegistrations.ticketCode, ticketCode));
		if (!reg) throw new NotFoundException("Ticket code not found");

		const [event] = await db
			.select()
			.from(specialEvents)
			.where(eq(specialEvents.id, reg.eventId));

		const authorized =
			reg.status === "confirmed" || reg.status === "checked_in";

		return {
			ticketCode: reg.ticketCode,
			guestName: reg.guestName,
			status: reg.status,
			eventTitle: event?.title ?? "Nachee Event",
			eventDateLabel: event?.eventDateLabel ?? "",
			mode: event?.mode ?? "in_person",
			venueLocation: event?.venueLocation ?? null,
			privateVirtualUrl: authorized ? (event?.privateVirtualUrl ?? null) : null,
		};
	}

	// ---------------- Admin Events, Form Builder & Registrations (UI-ADM-09) ----------------

	@Get("admin/events")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("events.read")
	@ApiOperation({
		operationId: "adminListSpecialEvents",
		summary: "List all special events including drafts and closed events",
	})
	async adminListEvents() {
		const db = this.getDb();
		const rows = await db
			.select()
			.from(specialEvents)
			.orderBy(desc(specialEvents.createdAt));
		return { events: rows };
	}

	@Post("admin/events")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("events.write")
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		operationId: "adminCreateSpecialEvent",
		summary:
			"Create a special event with initial immutable form version v1 (system contact fields locked)",
	})
	async adminCreateEvent(
		@Body(new ZodValidationPipe(upsertSpecialEventSchema))
		body: typeof specialEvents.$inferInsert,
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const [created] = await db
			.insert(specialEvents)
			.values({
				...body,
				priceMinor: body.isFree ? 0 : (body.priceMinor ?? 0),
				createdByUserId: req.principal?.userId ?? null,
			})
			.returning();

		if (created) {
			await db.insert(eventFormVersions).values({
				eventId: created.id,
				versionNumber: 1,
				fieldsJson: DEFAULT_SYSTEM_FIELDS,
				isPublished: true,
				createdByUserId: req.principal?.userId ?? null,
			});

			await db.insert(auditLogs).values({
				actorUserId: req.principal?.userId ?? null,
				actorRole: req.principal?.roles?.[0] ?? "admin",
				action: "events.created",
				targetType: "special_event",
				targetId: created.id,
				requestId: req.requestId ?? "unknown",
				result: "success",
			});
		}

		return { event: created };
	}

	@Post("admin/events/:id/form-versions")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("events.write")
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		operationId: "adminPublishEventFormVersion",
		summary:
			"Publish a new immutable registration form version without mutating historical responses",
	})
	async adminPublishFormVersion(
		@Param("id") id: string,
		@Body(new ZodValidationPipe(publishEventFormVersionSchema))
		body: { fields: EventFormField[] },
		@Req() req: AuthenticatedRequest,
	) {
		const validation = validateEventFormFields(body.fields);
		if (!validation.valid) {
			throw new BadRequestException(validation.error);
		}

		const db = this.getDb();
		const [event] = await db
			.select()
			.from(specialEvents)
			.where(eq(specialEvents.id, id));
		if (!event) throw new NotFoundException(`Event '${id}' not found`);

		const nextVersion = event.activeFormVersionNumber + 1;
		const [createdVersion] = await db
			.insert(eventFormVersions)
			.values({
				eventId: id,
				versionNumber: nextVersion,
				fieldsJson: body.fields,
				isPublished: true,
				createdByUserId: req.principal?.userId ?? null,
			})
			.returning();

		await db
			.update(specialEvents)
			.set({ activeFormVersionNumber: nextVersion, updatedAt: new Date() })
			.where(eq(specialEvents.id, id));

		return { formVersion: createdVersion };
	}

	@Get("admin/events/:id/registrations")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("events.read")
	@ApiOperation({
		operationId: "adminListEventRegistrations",
		summary: "List all guest registrations and submitted answers for an event",
	})
	async adminListRegistrations(@Param("id") id: string) {
		const db = this.getDb();
		const rows = await db
			.select()
			.from(eventRegistrations)
			.where(eq(eventRegistrations.eventId, id))
			.orderBy(desc(eventRegistrations.createdAt));
		return { registrations: rows };
	}

	@Patch("admin/events/registrations/:registrationId/check-in")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("events.write")
	@ApiOperation({
		operationId: "adminCheckInEventAttendee",
		summary: "Mark a confirmed event attendee as checked in",
	})
	async adminCheckIn(@Param("registrationId") registrationId: string) {
		const db = this.getDb();
		const [updated] = await db
			.update(eventRegistrations)
			.set({
				status: "checked_in",
				checkedInAt: new Date(),
				updatedAt: new Date(),
			})
			.where(eq(eventRegistrations.id, registrationId))
			.returning();
		if (!updated) {
			throw new NotFoundException(`Registration '${registrationId}' not found`);
		}
		return { registration: updated };
	}
}
