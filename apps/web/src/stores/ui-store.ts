import { create } from "zustand";

interface UiState {
	megaMenuOpen: boolean;
	mobileMenuOpen: boolean;
	mobileCategorySearch: string;
	adminDrawerOpen: boolean;
	adminCommandOpen: boolean;
	adminSidebarCollapsed: boolean;
	setMegaMenuOpen: (open: boolean) => void;
	toggleMegaMenu: () => void;
	setMobileMenuOpen: (open: boolean) => void;
	setMobileCategorySearch: (query: string) => void;
	setAdminDrawerOpen: (open: boolean) => void;
	setAdminCommandOpen: (open: boolean) => void;
	toggleAdminSidebar: () => void;
	closeAllMenus: () => void;
}

/**
 * Transient UI state only — server state belongs strictly in TanStack Query.
 */
export const useUiStore = create<UiState>((set) => ({
	megaMenuOpen: false,
	mobileMenuOpen: false,
	mobileCategorySearch: "",
	adminDrawerOpen: false,
	adminCommandOpen: false,
	adminSidebarCollapsed: false,
	setMegaMenuOpen: (open) => set({ megaMenuOpen: open }),
	toggleMegaMenu: () => set((s) => ({ megaMenuOpen: !s.megaMenuOpen })),
	setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
	setMobileCategorySearch: (query) => set({ mobileCategorySearch: query }),
	setAdminDrawerOpen: (open) => set({ adminDrawerOpen: open }),
	setAdminCommandOpen: (open) => set({ adminCommandOpen: open }),
	toggleAdminSidebar: () =>
		set((s) => ({ adminSidebarCollapsed: !s.adminSidebarCollapsed })),
	closeAllMenus: () =>
		set({
			megaMenuOpen: false,
			mobileMenuOpen: false,
			adminDrawerOpen: false,
		}),
}));
