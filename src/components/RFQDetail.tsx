"use client";

import { useMemo, useState } from "react";
import { useDashboardStore } from "@/lib/store";
import { STATUS_CONFIG, PIPELINE_STAGES, type RFQStatus } from "@/lib/types";
import type { ParsedRFQDetails } from "@/lib/types";
import { formatDistanceToNow, format } from "date-fns";
import {
  Mail,
  Building2,
  User,
  Phone,
  FileText,
  Send,
  CheckCircle2,
  XCircle,
  Clock,
  Package,
  Palette,
  Ruler,
  Layers,
  MessageSquare,
  ArrowRight,
  AlertCircle,
  Archive,
  Trophy,
} from "lucide-react";

export default function RFQDetail() {
  const { rfqs, selectedRFQId, updateRFQStatus, createEstimate } =
    useDashboardStore();
  const [isCreatingEstimate, setIsCreatingEstimate] = useState(false);

  const rfq = useMemo(
    () => rfqs.find((r) => r.id === selectedRFQId),
    [rfqs, selectedRFQId]
  );

  if (!rfq) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-surface mx-auto mb-4 flex items-center justify-center">
            <Mail className="w-7 h-7 text-muted" />
          </div>
          <p className="text-sm text-muted">Select an RFQ to view details</p>
          <p className="text-xs text-muted/60 mt-1">
            Click on any request from the list
          </p>
        </div>
      </div>
    );
  }

  const statusConfig =
    STATUS_CONFIG[rfq.status as RFQStatus] || STATUS_CONFIG.new;

  const parsed: ParsedRFQDetails | null = rfq.parsedDetails
    ? JSON.parse(rfq.parsedDetails)
    : null;

  const questions: string[] = rfq.questionsAsked
    ? JSON.parse(rfq.questionsAsked)
    : [];

  const replies: { text: string; receivedAt: string }[] = rfq.customerReplies
    ? JSON.parse(rfq.customerReplies)
    : [];

  const currentStageIndex = PIPELINE_STAGES.indexOf(rfq.status as RFQStatus);

  const handleCreateEstimate = async () => {
    setIsCreatingEstimate(true);
    await createEstimate(rfq.id);
    setIsCreatingEstimate(false);
  };

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border p-4">
        <div className="flex items-start justify-between">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-foreground truncate">
              {rfq.subject}
            </h2>
            <div className="flex items-center gap-3 mt-1">
              <span className="flex items-center gap-1 text-xs text-muted">
                <User className="w-3 h-3" />
                {rfq.senderName || rfq.senderEmail}
              </span>
              <span className="flex items-center gap-1 text-xs text-muted">
                <Building2 className="w-3 h-3" />
                {rfq.shop.name}
              </span>
              <span className="flex items-center gap-1 text-xs text-muted">
                <Clock className="w-3 h-3" />
                {format(new Date(rfq.receivedAt), "MMM d, yyyy h:mm a")}
              </span>
            </div>
          </div>
          <span
            className={`shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${statusConfig.bgColor} ${statusConfig.color}`}
          >
            {statusConfig.label}
          </span>
        </div>

        {/* Pipeline */}
        <div className="flex items-center gap-1 mt-4 overflow-x-auto pb-1">
          {PIPELINE_STAGES.map((stage, i) => {
            const stageConfig = STATUS_CONFIG[stage];
            const isActive = i <= currentStageIndex;
            const isCurrent = stage === rfq.status;
            return (
              <div key={stage} className="flex items-center gap-1">
                <div
                  className={`px-2 py-1 rounded-md text-[10px] font-medium whitespace-nowrap transition-all ${
                    isCurrent
                      ? `${stageConfig.bgColor} ${stageConfig.color} border`
                      : isActive
                        ? "bg-surface text-foreground/70"
                        : "bg-surface/50 text-muted/40"
                  }`}
                >
                  {stageConfig.label}
                </div>
                {i < PIPELINE_STAGES.length - 1 && (
                  <ArrowRight
                    className={`w-3 h-3 shrink-0 ${
                      isActive ? "text-muted" : "text-muted/20"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Parsed Details */}
        {parsed && (
          <section className="glass-card rounded-xl p-4">
            <h3 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
              <FileText className="w-4 h-4 text-accent" />
              AI-Parsed Details
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {parsed.projectType && (
                <DetailItem
                  icon={<Package className="w-3.5 h-3.5" />}
                  label="Project Type"
                  value={parsed.projectType}
                />
              )}
              {parsed.quantity && (
                <DetailItem
                  icon={<Layers className="w-3.5 h-3.5" />}
                  label="Quantity"
                  value={String(parsed.quantity)}
                />
              )}
              {parsed.size && (
                <DetailItem
                  icon={<Ruler className="w-3.5 h-3.5" />}
                  label="Size"
                  value={parsed.size}
                />
              )}
              {parsed.colors && (
                <DetailItem
                  icon={<Palette className="w-3.5 h-3.5" />}
                  label="Colors"
                  value={parsed.colors}
                />
              )}
              {parsed.paperStock && (
                <DetailItem
                  icon={<FileText className="w-3.5 h-3.5" />}
                  label="Paper Stock"
                  value={parsed.paperStock}
                />
              )}
              {parsed.turnaround && (
                <DetailItem
                  icon={<Clock className="w-3.5 h-3.5" />}
                  label="Turnaround"
                  value={parsed.turnaround}
                />
              )}
            </div>
            {parsed.finishing && parsed.finishing.length > 0 && (
              <div className="mt-3 pt-3 border-t border-border">
                <span className="text-[10px] text-muted uppercase tracking-wider">
                  Finishing
                </span>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {parsed.finishing.map((f) => (
                    <span
                      key={f}
                      className="px-2 py-0.5 rounded-full bg-surface text-xs text-foreground/80"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {parsed.missingInfo.length > 0 && (
              <div className="mt-3 pt-3 border-t border-border">
                <span className="text-[10px] text-muted uppercase tracking-wider flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 text-amber-400" />
                  Missing Information
                </span>
                <ul className="mt-1 space-y-1">
                  {parsed.missingInfo.map((info, i) => (
                    <li
                      key={i}
                      className="text-xs text-amber-400/80 flex items-start gap-1.5"
                    >
                      <span className="mt-1 w-1 h-1 rounded-full bg-amber-400/60 shrink-0" />
                      {info}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {/* Customer Info */}
        {rfq.customer && (
          <section className="glass-card rounded-xl p-4">
            <h3 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
              <User className="w-4 h-4 text-accent" />
              Customer
            </h3>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <User className="w-3.5 h-3.5 text-muted" />
                <span className="text-foreground">{rfq.customer.name}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Mail className="w-3.5 h-3.5 text-muted" />
                <span className="text-foreground">{rfq.customer.email}</span>
              </div>
              {rfq.customer.company && (
                <div className="flex items-center gap-2 text-sm">
                  <Building2 className="w-3.5 h-3.5 text-muted" />
                  <span className="text-foreground">{rfq.customer.company}</span>
                </div>
              )}
              {rfq.customer.phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="w-3.5 h-3.5 text-muted" />
                  <span className="text-foreground">{rfq.customer.phone}</span>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Questions & Replies */}
        {(questions.length > 0 || replies.length > 0) && (
          <section className="glass-card rounded-xl p-4">
            <h3 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-accent" />
              Conversation
            </h3>
            {questions.length > 0 && (
              <div className="mb-3">
                <span className="text-[10px] text-muted uppercase tracking-wider">
                  Questions Asked
                </span>
                <ul className="mt-1.5 space-y-1.5">
                  {questions.map((q, i) => (
                    <li
                      key={i}
                      className="text-xs text-foreground/80 bg-accent/5 rounded-lg p-2 border border-accent/10"
                    >
                      {q}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {replies.length > 0 && (
              <div>
                <span className="text-[10px] text-muted uppercase tracking-wider">
                  Customer Replies
                </span>
                {replies.map((reply, i) => (
                  <div
                    key={i}
                    className="mt-1.5 text-xs text-foreground/80 bg-emerald-500/5 rounded-lg p-2 border border-emerald-500/10"
                  >
                    <p>{reply.text}</p>
                    <span className="text-[10px] text-muted mt-1 block">
                      {formatDistanceToNow(new Date(reply.receivedAt), {
                        addSuffix: true,
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Original Email */}
        <section className="glass-card rounded-xl p-4">
          <h3 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
            <Mail className="w-4 h-4 text-accent" />
            Original Email
          </h3>
          <div className="text-xs text-foreground/70 leading-relaxed whitespace-pre-wrap bg-surface rounded-lg p-3 max-h-48 overflow-y-auto">
            {rfq.body}
          </div>
        </section>

        {/* Estimate Info */}
        {rfq.estimateId && (
          <section className="glass-card rounded-xl p-4">
            <h3 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-400" />
              PrintSmith Estimate
            </h3>
            <p className="text-sm text-foreground/80">
              Estimate #{rfq.estimateId}
            </p>
          </section>
        )}

        {/* Activity Log */}
        {rfq.activities && rfq.activities.length > 0 && (
          <section className="glass-card rounded-xl p-4">
            <h3 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4 text-accent" />
              Activity
            </h3>
            <div className="space-y-2">
              {rfq.activities.map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-start gap-2 text-xs"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
                  <div>
                    <p className="text-foreground/80">{activity.message}</p>
                    <span className="text-muted text-[10px]">
                      {formatDistanceToNow(new Date(activity.createdAt), {
                        addSuffix: true,
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Actions */}
        <div className="flex flex-wrap gap-2 pb-4">
          {rfq.status === "ready_to_estimate" && (
            <button
              onClick={handleCreateEstimate}
              disabled={isCreatingEstimate}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition-all disabled:opacity-50"
            >
              <FileText className="w-4 h-4" />
              {isCreatingEstimate ? "Creating..." : "Create Estimate"}
            </button>
          )}
          {rfq.status === "estimate_sent" && (
            <>
              <button
                onClick={() => updateRFQStatus(rfq.id, "won")}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-green-500/10 text-green-400 border border-green-500/20 hover:bg-green-500/20 transition-all"
              >
                <Trophy className="w-4 h-4" />
                Mark Won
              </button>
              <button
                onClick={() => updateRFQStatus(rfq.id, "lost")}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all"
              >
                <XCircle className="w-4 h-4" />
                Mark Lost
              </button>
            </>
          )}
          {!["archived", "won", "lost"].includes(rfq.status) && (
            <button
              onClick={() => updateRFQStatus(rfq.id, "archived")}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-muted border border-border hover:bg-surface-hover transition-all"
            >
              <Archive className="w-3.5 h-3.5" />
              Archive
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function DetailItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-muted mt-0.5">{icon}</span>
      <div>
        <span className="text-[10px] text-muted uppercase tracking-wider block">
          {label}
        </span>
        <span className="text-sm text-foreground">{value}</span>
      </div>
    </div>
  );
}
