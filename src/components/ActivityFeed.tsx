"use client";

import { useDashboardStore } from "@/lib/store";
import { formatDistanceToNow } from "date-fns";
import {
  Mail,
  Bot,
  Send,
  FileText,
  MessageSquare,
  AlertCircle,
  ArrowRight,
} from "lucide-react";

const ACTIVITY_ICONS: Record<string, React.ReactNode> = {
  rfq_received: <Mail className="w-3.5 h-3.5 text-blue-400" />,
  ai_parsed: <Bot className="w-3.5 h-3.5 text-purple-400" />,
  auto_reply_sent: <Send className="w-3.5 h-3.5 text-cyan-400" />,
  customer_reply: <MessageSquare className="w-3.5 h-3.5 text-green-400" />,
  estimate_created: <FileText className="w-3.5 h-3.5 text-emerald-400" />,
  estimate_sent: <Send className="w-3.5 h-3.5 text-green-400" />,
  status_change: <ArrowRight className="w-3.5 h-3.5 text-muted" />,
  error: <AlertCircle className="w-3.5 h-3.5 text-red-400" />,
};

export default function ActivityFeed() {
  const { stats, setSelectedRFQId } = useDashboardStore();
  const activities = stats?.recentActivities || [];

  if (activities.length === 0) {
    return (
      <div className="glass-card rounded-xl p-4">
        <h3 className="text-sm font-medium text-foreground mb-3">
          Recent Activity
        </h3>
        <p className="text-xs text-muted text-center py-4">
          No activity yet. Sync your email to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="glass-card rounded-xl p-4">
      <h3 className="text-sm font-medium text-foreground mb-3">
        Recent Activity
      </h3>
      <div className="space-y-2.5">
        {activities.map((activity, index) => (
          <button
            key={activity.id}
            onClick={() => activity.rfq && setSelectedRFQId(activity.rfq.id)}
            className="w-full flex items-start gap-2.5 text-left animate-slide-in hover:bg-surface-hover rounded-lg p-1.5 -m-1.5 transition-colors"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <div className="mt-0.5 shrink-0">
              {ACTIVITY_ICONS[activity.type] || (
                <ArrowRight className="w-3.5 h-3.5 text-muted" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-foreground/80 leading-relaxed">
                {activity.message}
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                {activity.rfq && (
                  <span className="text-[10px] text-accent truncate">
                    {activity.rfq.senderName || activity.rfq.subject}
                  </span>
                )}
                <span className="text-[10px] text-muted shrink-0">
                  {formatDistanceToNow(new Date(activity.createdAt), {
                    addSuffix: true,
                  })}
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
