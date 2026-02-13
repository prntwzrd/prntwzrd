"use client";

import { useDashboardStore } from "@/lib/store";
import { STATUS_CONFIG, type RFQStatus } from "@/lib/types";
import { formatDistanceToNow } from "date-fns";
import {
  Search,
  ChevronRight,
  Building2,
  Clock,
  User,
} from "lucide-react";

export default function RFQList() {
  const {
    rfqs,
    selectedRFQId,
    setSelectedRFQId,
    searchQuery,
    setSearchQuery,
    fetchRFQs,
    isLoading,
  } = useDashboardStore();

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    fetchRFQs();
  };

  return (
    <div className="flex flex-col h-full">
      {/* Search */}
      <div className="p-3 border-b border-border">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input
            type="text"
            placeholder="Search RFQs..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-surface border border-border text-sm text-foreground placeholder-muted focus:outline-none focus:border-accent/50 transition-colors"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="p-6 text-center text-muted text-sm">Loading...</div>
        ) : rfqs.length === 0 ? (
          <div className="p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-surface mx-auto mb-3 flex items-center justify-center">
              <Search className="w-5 h-5 text-muted" />
            </div>
            <p className="text-sm text-muted">No RFQs found</p>
            <p className="text-xs text-muted/60 mt-1">
              Sync your email to fetch new requests
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {rfqs.map((rfq, index) => {
              const statusConfig =
                STATUS_CONFIG[rfq.status as RFQStatus] || STATUS_CONFIG.new;
              const isSelected = selectedRFQId === rfq.id;

              return (
                <button
                  key={rfq.id}
                  onClick={() => setSelectedRFQId(rfq.id)}
                  className={`w-full text-left p-3.5 transition-all animate-fade-in ${
                    isSelected
                      ? "bg-accent/5 border-l-2 border-l-accent"
                      : "hover:bg-surface-hover border-l-2 border-l-transparent"
                  }`}
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <h3 className="text-sm font-medium text-foreground truncate leading-tight">
                      {rfq.subject}
                    </h3>
                    <ChevronRight className="w-3.5 h-3.5 text-muted shrink-0 mt-0.5" />
                  </div>

                  <div className="flex items-center gap-3 mb-2">
                    <span className="flex items-center gap-1 text-xs text-muted">
                      <User className="w-3 h-3" />
                      {rfq.senderName || rfq.senderEmail}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-muted">
                      <Building2 className="w-3 h-3" />
                      {rfq.shop.name}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${statusConfig.bgColor} ${statusConfig.color}`}
                    >
                      {statusConfig.label}
                    </span>
                    <span className="flex items-center gap-1 text-[10px] text-muted">
                      <Clock className="w-3 h-3" />
                      {formatDistanceToNow(new Date(rfq.receivedAt), {
                        addSuffix: true,
                      })}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
