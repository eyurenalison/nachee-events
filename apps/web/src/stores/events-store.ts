import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface EventFormFieldItem {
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

export interface SpecialEventItem {
	id: string;
	slug: string;
	title: string;
	category: string;
	summary: string;
	description: string;
	coverImageUrl: string;
	mode: "in_person" | "virtual" | "hybrid";
	venueLocation: string;
	privateVirtualUrl?: string;
	eventDateLabel: string;
	isPast?: boolean;
	capacity: number;
	seatsReserved: number;
	isFree: boolean;
	priceMinor: number;
	currency: "NGN" | "USD" | "GBP";
	status: "draft" | "published" | "closed" | "cancelled";
	formVersionNumber: number;
	formFields: EventFormFieldItem[];
}

export interface EventRegistrationItem {
	id: string;
	eventId: string;
	eventTitle: string;
	formVersionNumber: number;
	ticketCode: string;
	guestName: string;
	guestEmail: string;
	guestPhone: string;
	answers: Record<string, string | boolean>;
	status: "pending_payment" | "confirmed" | "checked_in" | "cancelled";
	createdAt: string;
	checkedInAt?: string;
}

export const SYSTEM_EVENT_FIELDS: EventFormFieldItem[] = [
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

const INITIAL_EVENTS: SpecialEventItem[] = [
	{
		id: "evt-1",
		slug: "sculptural-cake-styling-live-workshop",
		title: "Sculptural Cake Styling & Floral Finishing Workshop",
		category: "Masterclass",
		summary:
			"Hands-on studio workshop covering matte fondant finishes, internal tier support, and blush-plum sugar floristry.",
		description:
			"Join our lead baking director for an intensive studio session designed for event bakers and aspiring cake artists. Includes live demonstrations, tasting notes, and Q&A.",
		coverImageUrl: "/images/editorial-cake-bright.jpg",
		mode: "in_person",
		venueLocation: "Nachee Studio, Lagos",
		eventDateLabel: "January 24, 2027 · 10:00 AM",
		capacity: 30,
		seatsReserved: 12,
		isFree: false,
		priceMinor: 7_500_000, // ₦75,000
		currency: "NGN",
		status: "published",
		formVersionNumber: 1,
		formFields: [
			...SYSTEM_EVENT_FIELDS,
			{
				id: "cf-1",
				key: "experience_level",
				label: "Current Baking Experience",
				type: "select",
				required: true,
				options: ["Beginner", "Intermediate", "Professional Baker"],
			},
			{
				id: "cf-2",
				key: "dietary_notes",
				label: "Dietary Notes or Allergies",
				type: "short_text",
				required: false,
				placeholder: "Optional",
			},
		],
	},
	{
		id: "evt-2",
		slug: "wedding-planning-open-house-webinar",
		title: "Stress-Free Wedding Planning Open House",
		category: "Training",
		summary:
			"Free live virtual Q&A walking engaged couples through realistic wedding timelines, vendor budgets, and celebration cake planning.",
		description:
			"Bring your questions for our senior planning team. Confirmed registrants receive the private virtual meeting link immediately upon registration.",
		coverImageUrl: "/images/hero-luxury-bright.jpg",
		mode: "virtual",
		venueLocation: "Private Virtual Session",
		privateVirtualUrl: "https://meet.nachee-events.example/wedding-open-house",
		eventDateLabel: "February 07, 2027 · 5:00 PM WAT",
		capacity: 150,
		seatsReserved: 42,
		isFree: true,
		priceMinor: 0,
		currency: "NGN",
		status: "published",
		formVersionNumber: 1,
		formFields: [
			...SYSTEM_EVENT_FIELDS,
			{
				id: "cf-3",
				key: "target_wedding_month",
				label: "Preferred Wedding Month / Year",
				type: "short_text",
				required: false,
				placeholder: "e.g. November 2027",
			},
		],
	},
];

const INITIAL_REGISTRATIONS: EventRegistrationItem[] = [
	{
		id: "reg-1",
		eventId: "evt-2",
		eventTitle: "Stress-Free Wedding Planning Open House",
		formVersionNumber: 1,
		ticketCode: "TKT-2027-W001",
		guestName: "Zainab Bello",
		guestEmail: "zainab@example.com",
		guestPhone: "+2348022223333",
		answers: {
			target_wedding_month: "October 2027",
		},
		status: "confirmed",
		createdAt: "Today, 09:30",
	},
];

interface EventsStoreState {
	events: SpecialEventItem[];
	registrations: EventRegistrationItem[];
	createEvent: (
		input: Omit<
			SpecialEventItem,
			"id" | "seatsReserved" | "formVersionNumber" | "formFields"
		> & { formFields?: EventFormFieldItem[] },
	) => SpecialEventItem;
	updateEvent: (
		eventId: string,
		patch: Partial<
			Omit<
				SpecialEventItem,
				"id" | "seatsReserved" | "formVersionNumber" | "formFields"
			>
		>,
		nextFormFields?: EventFormFieldItem[],
	) => number;
	updateEventStatus: (
		eventId: string,
		status: SpecialEventItem["status"],
	) => void;
	publishFormVersion: (eventId: string, fields: EventFormFieldItem[]) => number;
	registerGuest: (params: {
		eventSlug: string;
		guestName: string;
		guestEmail: string;
		guestPhone: string;
		answers: Record<string, string | boolean>;
	}) => {
		registration: EventRegistrationItem | null;
		event: SpecialEventItem | null;
		error?: string;
	};
	confirmRegistrationByTicket: (ticketCode: string) => void;
	checkInRegistration: (registrationId: string) => void;
}

export const useEventsStore = create<EventsStoreState>()(
	persist(
		(set, get) => ({
			events: INITIAL_EVENTS,
			registrations: INITIAL_REGISTRATIONS,

			createEvent: (input) => {
				const { formFields, ...rest } = input;
				const created: SpecialEventItem = {
					...rest,
					id: `evt-${Date.now()}`,
					seatsReserved: 0,
					formVersionNumber: 1,
					formFields:
						formFields && formFields.length >= 3
							? formFields
							: [...SYSTEM_EVENT_FIELDS],
				};
				set((s) => ({ events: [created, ...s.events] }));
				return created;
			},

			updateEvent: (eventId, patch, nextFormFields) => {
				let version = 1;
				set((s) => ({
					events: s.events.map((e) => {
						if (e.id !== eventId) return e;
						const formChanged =
							nextFormFields &&
							JSON.stringify(nextFormFields) !== JSON.stringify(e.formFields);
						version = formChanged
							? e.formVersionNumber + 1
							: e.formVersionNumber;
						return {
							...e,
							...patch,
							formVersionNumber: version,
							formFields: nextFormFields ?? e.formFields,
						};
					}),
				}));
				return version;
			},

			updateEventStatus: (eventId, status) => {
				set((s) => ({
					events: s.events.map((e) =>
						e.id === eventId ? { ...e, status } : e,
					),
				}));
			},

			publishFormVersion: (eventId, fields) => {
				let nextVersion = 1;
				set((s) => ({
					events: s.events.map((e) => {
						if (e.id !== eventId) return e;
						nextVersion = e.formVersionNumber + 1;
						return {
							...e,
							formVersionNumber: nextVersion,
							formFields: fields,
						};
					}),
				}));
				return nextVersion;
			},

			registerGuest: (params) => {
				const state = get();
				const evt = state.events.find((e) => e.slug === params.eventSlug);
				if (evt?.status !== "published") {
					return {
						registration: null,
						event: null,
						error: "This event is not open for registration.",
					};
				}
				if (evt.seatsReserved >= evt.capacity) {
					return {
						registration: null,
						event: evt,
						error: "This event is at full capacity.",
					};
				}

				const ticketCode = `TKT-${Date.now().toString(36).toUpperCase().slice(-6)}`;
				const reg: EventRegistrationItem = {
					id: `reg-${Date.now()}`,
					eventId: evt.id,
					eventTitle: evt.title,
					formVersionNumber: evt.formVersionNumber,
					ticketCode,
					guestName: params.guestName,
					guestEmail: params.guestEmail,
					guestPhone: params.guestPhone,
					answers: params.answers,
					status: evt.isFree ? "confirmed" : "pending_payment",
					createdAt: new Date().toLocaleTimeString([], {
						hour: "2-digit",
						minute: "2-digit",
					}),
				};

				set({
					events: state.events.map((e) =>
						e.id === evt.id ? { ...e, seatsReserved: e.seatsReserved + 1 } : e,
					),
					registrations: [reg, ...state.registrations],
				});

				return { registration: reg, event: evt };
			},

			confirmRegistrationByTicket: (ticketCode) => {
				set((s) => ({
					registrations: s.registrations.map((r) =>
						r.ticketCode === ticketCode ? { ...r, status: "confirmed" } : r,
					),
				}));
			},

			checkInRegistration: (registrationId) => {
				const now = new Date().toLocaleTimeString([], {
					hour: "2-digit",
					minute: "2-digit",
				});
				set((s) => ({
					registrations: s.registrations.map((r) =>
						r.id === registrationId
							? { ...r, status: "checked_in", checkedInAt: now }
							: r,
					),
				}));
			},
		}),
		{
			name: "nachee-events-store-v1",
		},
	),
);
