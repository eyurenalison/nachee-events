import type { CorrelatedRequest } from "../common/request-id.middleware.js";

export interface AuthenticatedPrincipal {
	userId: string;
	email: string;
	name: string;
	authSessionId: string;
	emailVerified: boolean;
	twoFactorEnabled: boolean;
	mfaVerified: boolean;
	roles: string[];
	permissions: string[];
}

export interface AuthenticatedRequest extends CorrelatedRequest {
	principal?: AuthenticatedPrincipal;
}
