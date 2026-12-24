import createClient from "openapi-fetch";
import type { paths } from "./schema.d.ts";

export interface ApiClientOptions {
	baseUrl: string;
}

export function createNacheeApiClient(options: ApiClientOptions) {
	return createClient<paths>({
		baseUrl: options.baseUrl,
		credentials: "include",
	});
}

export type { paths };
