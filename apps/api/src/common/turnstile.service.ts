import { Injectable } from "@nestjs/common";

export interface TurnstileVerificationResult {
	success: boolean;
	errorCodes: string[];
}

@Injectable()
export class TurnstileService {
	async verify(
		token: string,
		remoteIp?: string,
	): Promise<TurnstileVerificationResult> {
		const secret = process.env.TURNSTILE_SECRET_KEY ?? "";
		if (!secret) {
			return { success: false, errorCodes: ["missing-secret-key"] };
		}

		// Cloudflare's official always-pass test secret key for local/CI verification
		if (
			process.env.NODE_ENV !== "production" &&
			secret === "1x0000000000000000000000000000000AA"
		) {
			return { success: token.length > 0, errorCodes: [] };
		}

		const formData = new URLSearchParams();
		formData.set("secret", secret);
		formData.set("response", token);
		if (remoteIp) formData.set("remoteip", remoteIp);

		const response = await fetch(
			"https://challenges.cloudflare.com/turnstile/v0/siteverify",
			{
				method: "POST",
				body: formData,
			},
		);

		if (!response.ok) {
			return { success: false, errorCodes: ["siteverify-http-error"] };
		}

		const payload = (await response.json()) as {
			success?: boolean;
			"error-codes"?: string[];
		};
		return {
			success: Boolean(payload.success),
			errorCodes: payload["error-codes"] ?? [],
		};
	}
}
