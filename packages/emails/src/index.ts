import { render } from "@react-email/render";
import type * as React from "react";
import { Resend } from "resend";

export interface SendEmailInput {
	to: string;
	subject: string;
	templateKey: string;
	react: React.ReactElement;
	from?: string;
}

export interface SendEmailResult {
	provider: "resend";
	mode: "live_api" | "sandbox_stub";
	providerMessageId: string;
	html: string;
}

/**
 * Resend delivery adapter (P05-T05).
 * Uses Resend sandbox/stub mode unless RESEND_API_KEY and a verified sender domain are configured.
 */
export class EmailDeliveryAdapter {
	private readonly resend: Resend | null;
	private readonly defaultFrom: string;

	constructor(
		apiKey = process.env.RESEND_API_KEY,
		defaultFrom = process.env.EMAIL_FROM ??
			"Nachee Events <onboarding@resend.dev>",
	) {
		this.defaultFrom = defaultFrom;
		this.resend =
			apiKey && !apiKey.startsWith("re_placeholder")
				? new Resend(apiKey)
				: null;
	}

	async send(input: SendEmailInput): Promise<SendEmailResult> {
		const html = await render(input.react);

		if (!this.resend) {
			return {
				provider: "resend",
				mode: "sandbox_stub",
				providerMessageId: `sbx_email_${Date.now()}`,
				html,
			};
		}

		const result = await this.resend.emails.send({
			from: input.from ?? this.defaultFrom,
			to: input.to,
			subject: input.subject,
			html,
		});

		if (result.error) {
			throw new Error(result.error.message);
		}

		return {
			provider: "resend",
			mode: "live_api",
			providerMessageId: result.data?.id ?? `resend_${Date.now()}`,
			html,
		};
	}
}

export * from "./templates.js";
