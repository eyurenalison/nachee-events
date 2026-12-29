import { createHash, randomBytes } from "node:crypto";
import { parseServerEnv } from "@nachee/config";
import {
	createBookingSchema,
	createInvoiceSchema,
	createQuotationSchema,
	updateBookingStatusSchema,
} from "@nachee/contracts";
import {
	auditLogs,
	bookings,
	createQueryDb,
	desc,
	eq,
	invoices,
	outboxEvents,
	quotations,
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
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import {
	AuthGuard,
	PermissionsGuard,
	RequireAdminMfa,
	RequirePermissions,
} from "../auth/auth.guards.js";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { ZodValidationPipe } from "../common/zod-validation.pipe.js";

function hashToken(token: string): string {
	return createHash("sha256").update(token).digest("hex");
}

@ApiTags("Bookings, Quotations & Invoices")
@Controller()
export class BookingsController {
	private getDb() {
		const env = parseServerEnv();
		return createQueryDb({
			url: env.DATABASE_URL,
			driver: env.DATABASE_DRIVER,
		});
	}

	// ---------------- Scoped Guest View & Quote Acceptance (Account-Free) ----------------

	@Get("bookings/scoped/:token")
	@ApiOperation({
		operationId: "getScopedGuestBooking",
		summary:
			"View a booking, its active quotation, and deposit/balance invoices via a scoped guest link",
	})
	async getScopedBooking(@Param("token") token: string) {
		const db = this.getDb();
		const tokenHash = hashToken(token);
		const [booking] = await db
			.select()
			.from(bookings)
			.where(eq(bookings.scopedTokenHash, tokenHash));
		if (!booking) {
			throw new NotFoundException("Booking link is invalid or expired");
		}

		const quotes = await db
			.select()
			.from(quotations)
			.where(eq(quotations.bookingId, booking.id))
			.orderBy(desc(quotations.createdAt));

		const bookingInvoices = await db
			.select()
			.from(invoices)
			.where(eq(invoices.bookingId, booking.id))
			.orderBy(desc(invoices.createdAt));

		return {
			booking: {
				id: booking.id,
				bookingCode: booking.bookingCode,
				customerName: booking.customerName,
				categorySlug: booking.categorySlug,
				eventTitle: booking.eventTitle,
				eventDateLabel: booking.eventDateLabel,
				venueLocation: booking.venueLocation,
				guestCount: booking.guestCount,
				status: booking.status,
			},
			quotations: quotes,
			invoices: bookingInvoices,
		};
	}

	@Post("bookings/scoped/:token/accept")
	@HttpCode(HttpStatus.OK)
	@ApiOperation({
		operationId: "acceptScopedGuestQuotation",
		summary:
			"Guest accepts a sent quotation via scoped link; advances booking to awaiting_deposit or confirmed and issues deposit invoice if required",
	})
	async acceptScopedQuotation(@Param("token") token: string) {
		const db = this.getDb();
		const tokenHash = hashToken(token);
		const [booking] = await db
			.select()
			.from(bookings)
			.where(eq(bookings.scopedTokenHash, tokenHash));
		if (!booking) {
			throw new NotFoundException("Booking link is invalid or expired");
		}

		const [latestQuote] = await db
			.select()
			.from(quotations)
			.where(eq(quotations.bookingId, booking.id))
			.orderBy(desc(quotations.createdAt))
			.limit(1);

		if (!latestQuote) {
			throw new NotFoundException("No quotation available to accept");
		}

		await db
			.update(quotations)
			.set({
				status: "accepted",
				acceptedAt: new Date(),
				updatedAt: new Date(),
			})
			.where(eq(quotations.id, latestQuote.id));

		const nextBookingStatus =
			latestQuote.depositRequiredMinor > 0 ? "awaiting_deposit" : "confirmed";

		await db
			.update(bookings)
			.set({ status: nextBookingStatus, updatedAt: new Date() })
			.where(eq(bookings.id, booking.id));

		let depositInvoice = null;
		if (latestQuote.depositRequiredMinor > 0) {
			const [createdInv] = await db
				.insert(invoices)
				.values({
					invoiceNumber: `INV-${Date.now().toString(36).toUpperCase()}`,
					bookingId: booking.id,
					quotationId: latestQuote.id,
					invoiceType: "deposit",
					currency: latestQuote.currency,
					amountMinor: latestQuote.depositRequiredMinor,
					status: "issued",
					dueAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
				})
				.returning();
			depositInvoice = createdInv ?? null;
		}

		await db.insert(outboxEvents).values({
			aggregateType: "booking",
			aggregateId: booking.id,
			eventType: "booking.quotation_accepted",
			payloadJson: {
				bookingId: booking.id,
				bookingCode: booking.bookingCode,
				quotationId: latestQuote.id,
				nextBookingStatus,
			},
		});

		return {
			bookingStatus: nextBookingStatus,
			quotationId: latestQuote.id,
			depositInvoice,
		};
	}

	// ---------------- Admin Bookings, Quotations & Invoices (UI-ADM-10) ----------------

	@Get("admin/bookings")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("bookings.read")
	@ApiOperation({
		operationId: "adminListBookings",
		summary: "List bookings for admin calendar and operations view",
	})
	async adminListBookings() {
		const db = this.getDb();
		const items = await db
			.select()
			.from(bookings)
			.orderBy(desc(bookings.createdAt))
			.limit(100);
		return { bookings: items };
	}

	@Post("admin/bookings")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("bookings.write")
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		operationId: "adminCreateBooking",
		summary:
			"Create a booking from a guest enquiry or direct request and return its scoped guest link token",
	})
	async adminCreateBooking(
		@Body(new ZodValidationPipe(createBookingSchema))
		body: {
			enquiryId?: string | null;
			customerName: string;
			customerEmail: string;
			customerPhone: string;
			categorySlug: string;
			eventTitle: string;
			eventDateLabel?: string;
			venueLocation?: string;
			guestCount?: number;
			staffNotes?: string;
		},
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const rawToken = randomBytes(24).toString("hex");
		const bookingCode = `BK-${Date.now().toString(36).toUpperCase()}`;

		const [created] = await db
			.insert(bookings)
			.values({
				bookingCode,
				enquiryId: body.enquiryId ?? null,
				customerName: body.customerName,
				customerEmail: body.customerEmail,
				customerPhone: body.customerPhone,
				categorySlug: body.categorySlug,
				eventTitle: body.eventTitle,
				eventDateLabel: body.eventDateLabel ?? null,
				venueLocation: body.venueLocation ?? null,
				guestCount: body.guestCount ?? null,
				status: "under_review",
				scopedTokenHash: hashToken(rawToken),
				staffNotes: body.staffNotes ?? null,
				createdByUserId: req.principal?.userId ?? null,
			})
			.returning();

		await db.insert(auditLogs).values({
			actorUserId: req.principal?.userId ?? null,
			actorRole: req.principal?.roles?.[0] ?? "admin",
			action: "bookings.created",
			targetType: "booking",
			targetId: created?.id ?? bookingCode,
			requestId: req.requestId ?? "unknown",
			result: "success",
		});

		return {
			booking: created,
			guestScopedPath: `/bookings/${rawToken}`,
		};
	}

	@Patch("admin/bookings/:id/status")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("bookings.write")
	@ApiOperation({
		operationId: "adminUpdateBookingStatus",
		summary: "Advance booking fulfillment lifecycle status",
	})
	async adminUpdateBookingStatus(
		@Param("id") id: string,
		@Body(new ZodValidationPipe(updateBookingStatusSchema))
		body: { status: string; staffNotes?: string },
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const [updated] = await db
			.update(bookings)
			.set({
				status: body.status,
				...(body.staffNotes !== undefined
					? { staffNotes: body.staffNotes }
					: {}),
				updatedAt: new Date(),
			})
			.where(eq(bookings.id, id))
			.returning();
		if (!updated) throw new NotFoundException(`Booking '${id}' not found`);

		await db.insert(auditLogs).values({
			actorUserId: req.principal?.userId ?? null,
			actorRole: req.principal?.roles?.[0] ?? "admin",
			action: "bookings.status_updated",
			targetType: "booking",
			targetId: id,
			requestId: req.requestId ?? "unknown",
			result: "success",
			redactedChanges: { status: body.status },
		});

		return { booking: updated };
	}

	@Get("admin/quotations")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("bookings.read")
	@ApiOperation({
		operationId: "adminListQuotations",
		summary: "List all quotations",
	})
	async adminListQuotations() {
		const db = this.getDb();
		const items = await db
			.select()
			.from(quotations)
			.orderBy(desc(quotations.createdAt))
			.limit(100);
		return { quotations: items };
	}

	@Post("admin/quotations")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("bookings.write")
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		operationId: "adminCreateQuotation",
		summary:
			"Create and send an immutable quotation snapshot for a booking (integer minor currency units)",
	})
	async adminCreateQuotation(
		@Body(new ZodValidationPipe(createQuotationSchema))
		body: {
			bookingId: string;
			currency: "NGN" | "USD" | "GBP";
			items: Array<{ label: string; quantity: number; unitMinor: number }>;
			depositRequiredMinor: number;
			termsNote?: string;
			validDays: number;
		},
		@Req() req: AuthenticatedRequest,
	) {
		const db = this.getDb();
		const normalizedItems = body.items.map((item) => ({
			...item,
			totalMinor: item.quantity * item.unitMinor,
		}));
		const subtotalMinor = normalizedItems.reduce(
			(sum, i) => sum + i.totalMinor,
			0,
		);

		const [created] = await db
			.insert(quotations)
			.values({
				quoteNumber: `QT-${Date.now().toString(36).toUpperCase()}`,
				bookingId: body.bookingId,
				currency: body.currency,
				itemsJson: normalizedItems,
				subtotalMinor,
				depositRequiredMinor: body.depositRequiredMinor,
				totalMinor: subtotalMinor,
				termsNote: body.termsNote ?? null,
				status: "sent",
				validUntil: new Date(Date.now() + body.validDays * 24 * 60 * 60 * 1000),
				createdByUserId: req.principal?.userId ?? null,
			})
			.returning();

		await db
			.update(bookings)
			.set({ status: "quoted", updatedAt: new Date() })
			.where(eq(bookings.id, body.bookingId));

		return { quotation: created };
	}

	@Get("admin/invoices")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("bookings.read")
	@ApiOperation({
		operationId: "adminListInvoices",
		summary: "List all deposit and balance invoices",
	})
	async adminListInvoices() {
		const db = this.getDb();
		const items = await db
			.select()
			.from(invoices)
			.orderBy(desc(invoices.createdAt))
			.limit(100);
		return { invoices: items };
	}

	@Post("admin/invoices")
	@UseGuards(AuthGuard, PermissionsGuard)
	@RequireAdminMfa()
	@RequirePermissions("bookings.write")
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({
		operationId: "adminCreateInvoice",
		summary: "Issue a deposit, balance, or full invoice for a booking",
	})
	async adminCreateInvoice(
		@Body(new ZodValidationPipe(createInvoiceSchema))
		body: {
			bookingId: string;
			quotationId?: string | null;
			invoiceType: "deposit" | "balance" | "full";
			currency: "NGN" | "USD" | "GBP";
			amountMinor: number;
			dueDays: number;
		},
	) {
		const db = this.getDb();
		const [created] = await db
			.insert(invoices)
			.values({
				invoiceNumber: `INV-${Date.now().toString(36).toUpperCase()}`,
				bookingId: body.bookingId,
				quotationId: body.quotationId ?? null,
				invoiceType: body.invoiceType,
				currency: body.currency,
				amountMinor: body.amountMinor,
				status: "issued",
				dueAt: new Date(Date.now() + body.dueDays * 24 * 60 * 60 * 1000),
			})
			.returning();

		return { invoice: created };
	}
}
