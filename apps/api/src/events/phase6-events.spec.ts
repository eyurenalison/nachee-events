import {
	type EventFormField,
	validateEventFormFields,
} from "@nachee/contracts";
import { describe, expect, it } from "vitest";

const BASE_SYSTEM_FIELDS: EventFormField[] = [
	{
		id: "f1",
		key: "full_name",
		label: "Full Name",
		type: "short_text",
		required: true,
		systemLocked: true,
	},
	{
		id: "f2",
		key: "email",
		label: "Email",
		type: "email",
		required: true,
		systemLocked: true,
	},
	{
		id: "f3",
		key: "phone",
		label: "Phone",
		type: "phone",
		required: true,
		systemLocked: true,
	},
];

describe("Phase 6 — Special Events & Configurable Form Validation", () => {
	it("accepts valid custom fields alongside locked system contact fields", () => {
		const res = validateEventFormFields([
			...BASE_SYSTEM_FIELDS,
			{
				id: "c1",
				key: "dietary_preference",
				label: "Dietary Preference",
				type: "select",
				required: false,
				options: ["Standard", "Vegetarian", "Nut-Free"],
			},
		]);
		expect(res.valid).toBe(true);
	});

	it("rejects removing or making optional any required system contact field", () => {
		const withoutPhone = BASE_SYSTEM_FIELDS.filter((f) => f.key !== "phone");
		expect(validateEventFormFields(withoutPhone).valid).toBe(false);

		const optionalEmail = BASE_SYSTEM_FIELDS.map((f) =>
			f.key === "email" ? { ...f, required: false } : f,
		);
		expect(validateEventFormFields(optionalEmail).valid).toBe(false);
	});

	it("rejects sensitive payment/card fields and unsafe HTML patterns in custom form definitions", () => {
		const cardField = validateEventFormFields([
			...BASE_SYSTEM_FIELDS,
			{
				id: "bad1",
				key: "credit_card",
				label: "Credit Card Number",
				type: "short_text",
				required: false,
			},
		]);
		expect(cardField.valid).toBe(false);

		const xssField = validateEventFormFields([
			...BASE_SYSTEM_FIELDS,
			{
				id: "bad2",
				key: "note",
				label: "<script>alert(1)</script>",
				type: "short_text",
				required: false,
			},
		]);
		expect(xssField.valid).toBe(false);
	});
});
