"use client";

import { useDashboardStore } from "@/lib/store";
import {
  Inbox,
  MessageSquare,
  FileText,
  Send,
  Trophy,
  TrendingUp,
} from "lucide-react";

const statCards: {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
  bgClass: string;
  suffix?: string;
}[] = [
  {
    key: "new",
    label: "New",
    icon: Inbox,
    colorClass: "text-blue-400",
    bgClass: "bg-blue-500/10",
  },
  {
    key: "awaitingReply",
    label: "Awaiting Reply",
    icon: MessageSquare,
    colorClass: "text-orange-400",
    bgClass: "bg-orange-500/10",
  },
  {
    key: "readyToEstimate",
    label: "Ready to Quote",
    icon: FileText,
    colorClass: "text-cyan-400",
    bgClass: "bg-cyan-500/10",
  },
  {
    key: "estimateSent",
    label: "Estimates Sent",
    icon: Send,
    colorClass: "text-green-400",
    bgClass: "bg-green-500/10",
  },
  {
    key: "won",
    label: "Won",
    icon: Trophy,
    colorClass: "text-emerald-400",
    bgClass: "bg-emerald-500/10",
  },
  {
    key: "winRate",
    label: "Win Rate",
    icon: TrendingUp,
    colorClass: "text-purple-400",
    bgClass: "bg-purple-500/10",
    suffix: "%",
  },
];

export default function StatsBar() {
  const { stats } = useDashboardStore();

  if (!stats) {
    return (
      <div className="grid grid-cols-6 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-[76px] rounded-xl bg-surface/50 border border-border animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {statCards.map((card) => {
        const Icon = card.icon;
        const raw = stats[card.key as keyof typeof stats];
        const value = typeof raw === "number" ? raw : 0;
        return (
          <div
            key={card.key}
            className="glass-card rounded-xl p-3.5 transition-all animate-fade-in"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] text-muted font-medium uppercase tracking-wider">
                {card.label}
              </span>
              <div className={`p-1.5 rounded-md ${card.bgClass}`}>
                <Icon className={`w-3 h-3 ${card.colorClass}`} />
              </div>
            </div>
            <p className={`text-xl font-semibold ${card.colorClass}`}>
              {value}
              {card.suffix || ""}
            </p>
          </div>
        );
      })}
    </div>
  );
}
