import { create } from "zustand";

interface Shop {
  id: string;
  name: string;
  code: string;
  email: string;
  _count: { rfqs: number };
}

interface RFQ {
  id: string;
  subject: string;
  body: string;
  senderEmail: string;
  senderName: string | null;
  receivedAt: string;
  status: string;
  parsedDetails: string | null;
  questionsAsked: string | null;
  customerReplies: string | null;
  estimateId: string | null;
  printSmithId: string | null;
  confidence: number | null;
  shopId: string;
  customerId: string | null;
  shop: { id: string; name: string; code: string };
  customer: {
    id: string;
    name: string;
    email: string;
    company: string | null;
    phone: string | null;
  } | null;
  activities: Activity[];
}

interface Activity {
  id: string;
  type: string;
  message: string;
  metadata: string | null;
  createdAt: string;
  rfq?: { id: string; subject: string; senderName: string | null };
}

interface Stats {
  total: number;
  active: number;
  new: number;
  parsing: number;
  awaitingReply: number;
  readyToEstimate: number;
  estimateCreated: number;
  estimateSent: number;
  won: number;
  lost: number;
  winRate: number;
  recentActivities: Activity[];
}

interface DashboardStore {
  shops: Shop[];
  rfqs: RFQ[];
  stats: Stats | null;
  selectedShopId: string | null;
  selectedRFQId: string | null;
  searchQuery: string;
  isSyncing: boolean;
  lastSyncAt: string | null;
  isLoading: boolean;

  setShops: (shops: Shop[]) => void;
  setRFQs: (rfqs: RFQ[]) => void;
  setStats: (stats: Stats) => void;
  setSelectedShopId: (id: string | null) => void;
  setSelectedRFQId: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  setIsSyncing: (syncing: boolean) => void;
  setLastSyncAt: (time: string) => void;
  setIsLoading: (loading: boolean) => void;

  fetchShops: () => Promise<void>;
  fetchRFQs: () => Promise<void>;
  fetchStats: () => Promise<void>;
  syncEmails: () => Promise<void>;
  updateRFQStatus: (id: string, status: string) => Promise<void>;
  createEstimate: (id: string) => Promise<{ success: boolean; error?: string }>;
}

export const useDashboardStore = create<DashboardStore>((set, get) => ({
  shops: [],
  rfqs: [],
  stats: null,
  selectedShopId: null,
  selectedRFQId: null,
  searchQuery: "",
  isSyncing: false,
  lastSyncAt: null,
  isLoading: false,

  setShops: (shops) => set({ shops }),
  setRFQs: (rfqs) => set({ rfqs }),
  setStats: (stats) => set({ stats }),
  setSelectedShopId: (id) => set({ selectedShopId: id }),
  setSelectedRFQId: (id) => set({ selectedRFQId: id }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setIsSyncing: (syncing) => set({ isSyncing: syncing }),
  setLastSyncAt: (time) => set({ lastSyncAt: time }),
  setIsLoading: (loading) => set({ isLoading: loading }),

  fetchShops: async () => {
    const res = await fetch("/api/shops");
    if (res.ok) {
      const shops = await res.json();
      set({ shops });
    }
  },

  fetchRFQs: async () => {
    const { selectedShopId, searchQuery } = get();
    const params = new URLSearchParams();
    if (selectedShopId) params.set("shopId", selectedShopId);
    if (searchQuery) params.set("search", searchQuery);

    set({ isLoading: true });
    const res = await fetch(`/api/rfqs?${params}`);
    if (res.ok) {
      const rfqs = await res.json();
      set({ rfqs });
    }
    set({ isLoading: false });
  },

  fetchStats: async () => {
    const { selectedShopId } = get();
    const params = new URLSearchParams();
    if (selectedShopId) params.set("shopId", selectedShopId);

    const res = await fetch(`/api/stats?${params}`);
    if (res.ok) {
      const stats = await res.json();
      set({ stats });
    }
  },

  syncEmails: async () => {
    set({ isSyncing: true });
    try {
      const res = await fetch("/api/sync", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        set({ lastSyncAt: data.syncedAt });
        await get().fetchRFQs();
        await get().fetchStats();
      }
    } finally {
      set({ isSyncing: false });
    }
  },

  updateRFQStatus: async (id, status) => {
    const res = await fetch(`/api/rfqs/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await get().fetchRFQs();
      await get().fetchStats();
    }
  },

  createEstimate: async (id) => {
    const res = await fetch(`/api/rfqs/${id}/estimate`, { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      await get().fetchRFQs();
      await get().fetchStats();
      return { success: true };
    }
    return { success: false, error: data.error };
  },
}));
