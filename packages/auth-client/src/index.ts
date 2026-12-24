import { twoFactorClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export interface AuthClientOptions {
	baseURL: string;
}

/**
 * Typed Better Auth client shared across apps/web (/admin) and apps/courses.
 * Uses HttpOnly/Secure credentials cookies; never stores auth tokens in localStorage.
 */
export function createNacheeAuthClient(options: AuthClientOptions) {
	return createAuthClient({
		baseURL: options.baseURL,
		fetchOptions: {
			credentials: "include",
		},
		plugins: [twoFactorClient()],
	});
}
