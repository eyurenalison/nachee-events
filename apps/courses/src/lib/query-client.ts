import { QueryClient } from "@tanstack/react-query";

export function createCoursesQueryClient() {
	return new QueryClient({
		defaultOptions: {
			queries: {
				staleTime: 10 * 60 * 1000,
				gcTime: 30 * 60 * 1000,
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
