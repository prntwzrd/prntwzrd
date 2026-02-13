"use client";

import { useEffect } from "react";
import { useDashboardStore } from "@/lib/store";
import {
  LayoutDashboard,
  Printer,
  RefreshCw,
  Inbox,
  Settings,
  Zap,
} from "lucide-react";

export default function Sidebar() {
  const {
    shops,
    selectedShopId,
    setSelectedShopId,
    isSyncing,
    syncEmails,
    lastSyncAt,
    fetchShops,
    fetchRFQs,
    fetchStats,
    stats,
  } = useDashboardStore();

  useEffect(() => {
    fetchShops();
  }, [fetchShops]);

  useEffect(() => {
    fetchRFQs();
    fetchStats();
  }, [selectedShopId, fetchRFQs, fetchStats]);

  return (
    <aside className="w-64 h-screen flex flex-col border-r border-border bg-surface/50 shrink-0">
      {/* Logo */}
      <div className="p-5 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-accent/20 flex items-center justify-center">
            <Zap className="w-4 h-4 text-accent" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-foreground">
              PrntWzrd
            </h1>
            <p className="text-[10px] text-muted uppercase tracking-widest">
              RFQ Dashboard
            </p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1">
        <button
          onClick={() => setSelectedShopId(null)}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all ${
            selectedShopId === null
              ? "bg-accent/10 text-accent border border-accent/20"
              : "text-muted hover:text-foreground hover:bg-surface-hover border border-transparent"
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          All Shops
          {stats && (
            <span className="ml-auto text-xs opacity-60">{stats.active}</span>
          )}
        </button>

        <div className="pt-3 pb-1.5 px-3">
          <span className="text-[10px] font-medium text-muted uppercase tracking-widest">
            Locations
          </span>
        </div>

        {shops.map((shop) => (
          <button
            key={shop.id}
            onClick={() => setSelectedShopId(shop.id)}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all ${
              selectedShopId === shop.id
                ? "bg-accent/10 text-accent border border-accent/20"
                : "text-muted hover:text-foreground hover:bg-surface-hover border border-transparent"
            }`}
          >
            <Printer className="w-4 h-4" />
            <span className="truncate">{shop.name}</span>
            <span className="ml-auto text-xs opacity-60">
              {shop._count.rfqs}
            </span>
          </button>
        ))}
      </nav>

      {/* Sync section */}
      <div className="p-3 border-t border-border space-y-2">
        <button
          onClick={syncEmails}
          disabled={isSyncing}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium bg-accent/10 text-accent hover:bg-accent/20 transition-all border border-accent/20 disabled:opacity-50"
        >
          <RefreshCw
            className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`}
          />
          {isSyncing ? "Syncing..." : "Sync Emails"}
        </button>
        {lastSyncAt && (
          <p className="text-[10px] text-muted text-center">
            Last sync:{" "}
            {new Date(lastSyncAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-border">
        <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-muted hover:text-foreground hover:bg-surface-hover transition-all">
          <Inbox className="w-4 h-4" />
          Email Settings
        </button>
        <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-muted hover:text-foreground hover:bg-surface-hover transition-all">
          <Settings className="w-4 h-4" />
          Configuration
        </button>
      </div>
    </aside>
  );
}
