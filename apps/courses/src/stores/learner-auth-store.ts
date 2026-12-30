import { create } from "zustand";
import {
	fetchLearnerSession,
	type LearnerPrincipal,
	signOutLearner,
} from "@/lib/learner-auth";

export interface LearnerProfile {
	id: string;
	name: string;
	email: string;
	initials: string;
	phone: string;
	location: string;
	bio: string;
}

interface LearnerAuthState {
	learner: LearnerProfile | null;
	sessionChecked: boolean;
	hydrateSession: () => Promise<void>;
	setFromPrincipal: (principal: LearnerPrincipal) => void;
	updateProfile: (
		patch: Partial<Pick<LearnerProfile, "name" | "phone" | "location" | "bio">>,
	) => void;
	signOut: () => Promise<void>;
}

function makeInitials(name: string): string {
	return name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((part) => part[0]?.toUpperCase() ?? "")
		.join("");
}

function principalToProfile(principal: LearnerPrincipal): LearnerProfile {
	const cleanName = principal.name?.trim() || "Nachee Learner";
	return {
		id: principal.userId,
		name: cleanName,
		email: principal.email,
		initials: makeInitials(cleanName) || "NL",
		phone: "",
		location: "",
		bio: "",
	};
}

/**
 * In-memory learner session state synchronized with Better Auth's HttpOnly cookie.
 * Never persists auth tokens in localStorage.
 */
export const useLearnerAuthStore = create<LearnerAuthState>((set) => ({
	learner: null,
	sessionChecked: false,
	hydrateSession: async () => {
		const principal = await fetchLearnerSession();
		set({
			learner: principal ? principalToProfile(principal) : null,
			sessionChecked: true,
		});
	},
	setFromPrincipal: (principal) =>
		set({
			learner: principalToProfile(principal),
			sessionChecked: true,
		}),
	updateProfile: (patch) =>
		set((state) => {
			if (!state.learner) return state;
			const nextName = patch.name?.trim() || state.learner.name;
			return {
				learner: {
					...state.learner,
					...patch,
					name: nextName,
					initials: makeInitials(nextName) || state.learner.initials,
				},
			};
		}),
	signOut: async () => {
		await signOutLearner();
		set({ learner: null, sessionChecked: true });
	},
}));
