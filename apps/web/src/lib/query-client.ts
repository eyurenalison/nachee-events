import { QueryClient } from "@tanstack/react-query";

/**
 * Shared QueryClient configured with zero automatic background polling.
 * Public projections refresh via event-driven invalidation / deliberate user navigation.
 */
export function createAppQueryClient() {
	return new QueryClient({
		defaultOptions: {
			queries: {
				staleTime: 30 * 60 * 1000,
				gcTime: 60 * 60 * 1000,
				refetchInterval: false,
				refetchOnWindowFocus: false,
				retry: 1,
			},
			mutations: {
				retry: 0,
			},
		},
	});
}
