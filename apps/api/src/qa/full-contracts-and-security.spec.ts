import {
	ALLOWED_CAMPAIGN_SEGMENTS,
	createBookingSchema,
	createCampaignSchema,
	createEnquirySchema,
	createPaymentIntentSchema,
	createQuotationSchema,
	createRefundSchema,
	isDisallowedShopSegment,
	submitEventRegistrationSchema,
	upsertFaqSchema,
	upsertLegalDocSchema,
	upsertSpecialEventSchema,
	validateEventFormFields,
} from "@nachee/contracts";
import { describe, expect, it } from "vitest";

describe("Full-App Contracts & Security Regression Suite", () => {
	describe("Events Form Builder & Registration Security", () => {
		const validSystemFields = [
			{
				id: "f1",
				key: "full_name",
				label: "Full Name",
				type: "short_text" as const,
				required: true,
				systemLocked: true,
			},
			{
				id: "f2",
				key: "email",
				label: "Email Address",
				type: "email" as const,
				required: true,
				systemLocked: true,
			},
			{
				id: "f3",
				key: "phone",
				label: "Phone Number",
				type: "phone" as const,
				required: true,
				systemLocked: true,
			},
		];

		it("accepts valid event forms with all required system contact fields", () => {
			const res = validateEventFormFields([
				...validSystemFields,
				{
					id: "f4",
					key: "dietary_notes",
					label: "Dietary Preferences",
					type: "short_text",
					required: false,
				},
			]);
			expect(res.valid).toBe(true);
		});

		it("rejects event forms missing required system contact fields or containing sensitive/XSS fields", () => {
			// Missing phone
			expect(validateEventFormFields(validSystemFields.slice(0, 2)).valid).toBe(
				false,
			);

			// Card / CVV / password / XSS injection patterns
			for (const badLabel of [
				"Credit Card Number",
				"Card CVV",
				"Bank BVN",
				"Account Password",
				"<script>alert(1)</script>",
			]) {
				const res = validateEventFormFields([
					...validSystemFields,
					{
						id: "f-bad",
						key: "custom_field",
						label: badLabel,
						type: "short_text",
						required: false,
					},
				]);
				expect(res.valid).toBe(false);
			}
		});

		it("validates special event creation and guest registration payloads", () => {
			expect(
				upsertSpecialEventSchema.safeParse({
					slug: "autumn-floral-masterclass",
					title: "Autumn Floral & Tablescape Masterclass",
					category: "Masterclass",
					summary: "Hands-on studio styling workshop in Lagos.",
					mode: "hybrid",
					eventDateLabel: "October 18, 2026",
					capacity: 40,
					isFree: true,
					priceMinor: 0,
					currency: "NGN",
					status: "published",
				}).success,
			).toBe(true);

			expect(
				submitEventRegistrationSchema.safeParse({
					formVersionNumber: 1,
					guestName: "Tolu Adeyemi",
					guestEmail: "tolu@example.com",
					guestPhone: "+2348012345678",
					answers: { dietary_notes: "No nuts" },
				}).success,
			).toBe(true);
		});
	});

	describe("Finance, Payments, Bookings & Refund Contracts", () => {
		it("enforces positive integer minor units and idempotency keys on payment intents", () => {
			const ok = createPaymentIntentSchema.safeParse({
				idempotencyKey: "enroll-cohort-12345",
				purpose: "course_enrollment",
				targetId: "coh-spring-2027",
				customerEmail: "learner@nachee-events.com",
				customerName: "Ada Learner",
				amountMinor: 25_000_000,
				currency: "NGN",
				provider: "paystack",
			});
			expect(ok.success).toBe(true);

			// Rejects floating-point Naira amounts or negative values
			expect(
				createPaymentIntentSchema.safeParse({
					idempotencyKey: "enroll-cohort-12345",
					purpose: "course_enrollment",
					targetId: "coh-spring-2027",
					customerEmail: "learner@nachee-events.com",
					customerName: "Ada Learner",
					amountMinor: 250.5,
					currency: "NGN",
					provider: "paystack",
				}).success,
			).toBe(false);

			// Rejects shop/cart/order purpose (deferred from MVP)
			expect(
				createPaymentIntentSchema.safeParse({
					idempotencyKey: "shop-order-12345",
					purpose: "shop_order",
					targetId: "prod-1",
					customerEmail: "buyer@example.com",
					customerName: "Buyer",
					amountMinor: 100_000,
					currency: "NGN",
					provider: "paystack",
				}).success,
			).toBe(false);
		});

		it("validates bookings, quotations, and refund reasons", () => {
			expect(
				createBookingSchema.safeParse({
					customerName: "Chidi Nwosu",
					customerEmail: "chidi@example.com",
					customerPhone: "+2348099988877",
					categorySlug: "weddings-traditional-white",
					eventTitle: "Nwosu Traditional & White Wedding",
					guestCount: 350,
				}).success,
			).toBe(true);

			expect(
				createQuotationSchema.safeParse({
					bookingId: "550e8400-e29b-41d4-a716-446655440000",
					currency: "NGN",
					items: [
						{
							label: "Full Wedding Direction & Floral Production",
							quantity: 1,
							unitMinor: 450_000_000,
						},
					],
					depositRequiredMinor: 150_000_000,
				}).success,
			).toBe(true);

			expect(
				createRefundSchema.safeParse({
					amountMinor: 5_000_000,
					reason: "Approved cancellation within policy window",
				}).success,
			).toBe(true);
			expect(createRefundSchema.safeParse({ reason: "no" }).success).toBe(
				false,
			);
		});
	});

	describe("Communications, Campaigns, Enquiries & Public CMS Contracts", () => {
		it("enforces approved MVP campaign segments and blocks shop segments", () => {
			expect(ALLOWED_CAMPAIGN_SEGMENTS).toContain("cohorts");
			expect(ALLOWED_CAMPAIGN_SEGMENTS).toContain("enquiries");
			expect(isDisallowedShopSegment("shop_customers")).toBe(true);
			expect(isDisallowedShopSegment("cart_abandoners")).toBe(true);
			expect(isDisallowedShopSegment("cohorts")).toBe(false);

			expect(
				createCampaignSchema.safeParse({
					name: "Spring Cohort Welcome",
					segmentType: "cohorts",
					templateKey: "cohort_announcement",
					subject: "Your Spring 2027 Cohort Begins Monday",
					bodyMarkdown: "Welcome to Nachee Events studio training.",
				}).success,
			).toBe(true);
		});

		it("validates guest consultation enquiries, FAQs, and versioned legal documents", () => {
			expect(
				createEnquirySchema.safeParse({
					fullName: "Amaka Obi",
					email: "amaka@example.com",
					phone: "+2348011122233",
					categorySlug: "corporate-events",
					eventDateText: "December 12, 2026",
					notes: "We need full production for our annual leadership gala.",
				}).success,
			).toBe(true);

			expect(
				upsertFaqSchema.safeParse({
					category: "Bookings",
					question: "How far in advance should we book our wedding?",
					answer: "We recommend booking 4 to 9 months ahead of your date.",
					displayOrder: 1,
					isPublished: true,
				}).success,
			).toBe(true);

			expect(
				upsertLegalDocSchema.safeParse({
					slug: "refund-policy",
					title: "Refund & Cancellation Policy",
					version: "1.0",
					bodyMarkdown: "# Refund Policy\nOwner-approved terms.",
					isPublished: true,
				}).success,
			).toBe(true);
		});
	});
});
