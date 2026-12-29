import {
	boolean,
	index,
	integer,
	jsonb,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from "drizzle-orm/pg-core";
import { users } from "./auth.js";

export interface EventFormFieldDefinition {
	id: string;
	key: string;
	label: string;
	type:
		| "short_text"
		| "long_text"
		| "email"
		| "phone"
		| "select"
		| "checkbox"
		| "number"
		| "date";
	required: boolean;
	systemLocked?: boolean;
	placeholder?: string;
	options?: string[];
}

/**
 * Special Events, Masterclasses & Trainings (P06-T01, FR-19, UI-PUB-06, UI-ADM-09).
 * privateVirtualUrl is NEVER exposed in public projections or unconfirmed responses.
 */
export const specialEvents = pgTable(
	"special_events",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		slug: text("slug").notNull(),
		title: text("title").notNull(),
		category: text("category").notNull().default("Masterclass"),
		summary: text("summary").notNull(),
		description: text("description"),
		coverImageUrl: text("cover_image_url"),
		mode: text("mode").notNull().default("in_person"), // in_person | virtual | hybrid
		venueLocation: text("venue_location"),
		privateVirtualUrl: text("private_virtual_url"),
		eventDateLabel: text("event_date_label").notNull(),
		startAt: timestamp("start_at", { withTimezone: true }),
		endAt: timestamp("end_at", { withTimezone: true }),
		capacity: integer("capacity").notNull().default(50),
		seatsReserved: integer("seats_reserved").notNull().default(0),
		isFree: boolean("is_free").notNull().default(true),
		priceMinor: integer("price_minor").notNull().default(0),
		currency: text("currency").notNull().default("NGN"),
		status: text("status").notNull().default("draft"), // draft | published | closed | cancelled
		activeFormVersionNumber: integer("active_form_version_number")
			.notNull()
			.default(1),
		createdByUserId: text("created_by_user_id").references(() => users.id, {
			onDelete: "set null",
		}),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("special_events_slug_uidx").on(table.slug),
		index("special_events_status_start_idx").on(table.status, table.startAt),
	],
);

/**
 * Immutable Event Registration Form Versions (P06-T01, P06-GATE).
 * Changing a published form creates a new version without corrupting historical answers.
 */
export const eventFormVersions = pgTable(
	"event_form_versions",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		eventId: uuid("event_id")
			.notNull()
			.references(() => specialEvents.id, { onDelete: "cascade" }),
		versionNumber: integer("version_number").notNull(),
		fieldsJson: jsonb("fields_json")
			.$type<EventFormFieldDefinition[]>()
			.notNull()
			.default([]),
		isPublished: boolean("is_published").notNull().default(true),
		createdByUserId: text("created_by_user_id").references(() => users.id, {
			onDelete: "set null",
		}),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("event_form_versions_event_ver_uidx").on(
			table.eventId,
			table.versionNumber,
		),
	],
);

/**
 * Guest Event Registrations linked to the exact immutable form version submitted (P06-T01).
 * Account-free by design; separate from service consultations.
 */
export const eventRegistrations = pgTable(
	"event_registrations",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		eventId: uuid("event_id")
			.notNull()
			.references(() => specialEvents.id, { onDelete: "cascade" }),
		formVersionId: uuid("form_version_id")
			.notNull()
			.references(() => eventFormVersions.id, { onDelete: "restrict" }),
		ticketCode: text("ticket_code").notNull(),
		guestName: text("guest_name").notNull(),
		guestEmail: text("guest_email").notNull(),
		guestPhone: text("guest_phone").notNull(),
		answersJson: jsonb("answers_json")
			.$type<Record<string, unknown>>()
			.notNull()
			.default({}),
		status: text("status").notNull().default("confirmed"), // pending_payment | confirmed | waitlisted | cancelled | checked_in
		paymentIntentId: text("payment_intent_id"),
		checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("event_registrations_ticket_uidx").on(table.ticketCode),
		index("event_registrations_event_status_idx").on(
			table.eventId,
			table.status,
		),
	],
);
