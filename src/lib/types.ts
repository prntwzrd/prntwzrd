export type RFQStatus =
  | "new"
  | "parsing"
  | "questions_sent"
  | "awaiting_reply"
  | "ready_to_estimate"
  | "estimate_created"
  | "estimate_sent"
  | "won"
  | "lost"
  | "archived";

export const STATUS_CONFIG: Record<
  RFQStatus,
  { label: string; color: string; bgColor: string; description: string }
> = {
  new: {
    label: "New RFQ",
    color: "text-blue-400",
    bgColor: "bg-blue-500/10 border-blue-500/20",
    description: "Just received, awaiting AI analysis",
  },
  parsing: {
    label: "Analyzing",
    color: "text-amber-400",
    bgColor: "bg-amber-500/10 border-amber-500/20",
    description: "AI is parsing the request",
  },
  questions_sent: {
    label: "Questions Sent",
    color: "text-purple-400",
    bgColor: "bg-purple-500/10 border-purple-500/20",
    description: "Follow-up questions emailed to customer",
  },
  awaiting_reply: {
    label: "Awaiting Reply",
    color: "text-orange-400",
    bgColor: "bg-orange-500/10 border-orange-500/20",
    description: "Waiting for customer response",
  },
  ready_to_estimate: {
    label: "Ready to Estimate",
    color: "text-cyan-400",
    bgColor: "bg-cyan-500/10 border-cyan-500/20",
    description: "All info gathered, estimate can be created",
  },
  estimate_created: {
    label: "Estimate Created",
    color: "text-emerald-400",
    bgColor: "bg-emerald-500/10 border-emerald-500/20",
    description: "PrintSmith estimate created, ready to finalize",
  },
  estimate_sent: {
    label: "Estimate Sent",
    color: "text-green-400",
    bgColor: "bg-green-500/10 border-green-500/20",
    description: "Estimate emailed to customer",
  },
  won: {
    label: "Won",
    color: "text-green-300",
    bgColor: "bg-green-500/15 border-green-500/30",
    description: "Customer accepted the estimate",
  },
  lost: {
    label: "Lost",
    color: "text-red-400",
    bgColor: "bg-red-500/10 border-red-500/20",
    description: "Customer declined or went elsewhere",
  },
  archived: {
    label: "Archived",
    color: "text-zinc-500",
    bgColor: "bg-zinc-500/10 border-zinc-500/20",
    description: "No longer active",
  },
};

export const PIPELINE_STAGES: RFQStatus[] = [
  "new",
  "parsing",
  "questions_sent",
  "awaiting_reply",
  "ready_to_estimate",
  "estimate_created",
  "estimate_sent",
];

export interface ParsedRFQDetails {
  projectType?: string;
  quantity?: number;
  size?: string;
  paperStock?: string;
  colors?: string;
  finishing?: string[];
  turnaround?: string;
  budget?: string;
  specialInstructions?: string;
  missingInfo: string[];
  suggestedQuestions: string[];
  detectedShop?: string;
  confidence: number;
}

export interface ShopConfig {
  id?: string;
  name: string;
  code: string;
  email: string;
  imapHost: string;
  imapPort: number;
  imapUser: string;
  imapPass: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  printSmithUrl?: string;
  printSmithApiKey?: string;
  keywords: string[];
}
