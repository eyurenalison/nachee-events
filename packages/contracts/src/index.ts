import { z } from "zod";

/**
 * RFC 9457 Problem Details error contract (§14.1).
 */
export const problemDetailsSchema = z.object({
	type: z.string().url().default("about:blank"),
	title: z.string(),
	status: z.number().int(),
	detail: z.string().optional(),
	instance: z.string().optional(),
	requestId: z.string(),
	errors: z
		.array(
			z.object({
				path: z.string(),
				message: z.string(),
			}),
		)
		.optional(),
});

export type ProblemDetails = z.infer<typeof problemDetailsSchema>;

export const claimLearningSessionSchema = z.object({
	deviceLabel: z.string().min(1).max(120).default("Web Browser"),
	browserBindingHash: z.string().min(16).max(128),
});

export type ClaimLearningSessionInput = z.infer<
	typeof claimLearningSessionSchema
>;

export const transferLearningSessionSchema = z.object({
	verificationCode: z.string().min(6).max(32),
	deviceLabel: z.string().min(1).max(120).default("Web Browser"),
	browserBindingHash: z.string().min(16).max(128),
});

export type TransferLearningSessionInput = z.infer<
	typeof transferLearningSessionSchema
>;

export const assignUserRoleSchema = z.object({
	roleCode: z.enum([
		"super_admin",
		"admin",
		"content_editor",
		"finance_manager",
		"support_agent",
		"learner",
		"customer",
	]),
});

export type AssignUserRoleInput = z.infer<typeof assignUserRoleSchema>;

export const verifyTurnstileSchema = z.object({
	token: z.string().min(1),
});

export * from "./cms.js";
export * from "./communications.js";
export * from "./events.js";
export * from "./finance.js";
export * from "./learning.js";
