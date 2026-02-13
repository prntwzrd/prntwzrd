import Anthropic from "@anthropic-ai/sdk";
import type { ParsedRFQDetails } from "./types";

const getClient = () => {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY is not configured");
  }
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
};

export async function parseRFQ(
  subject: string,
  body: string,
  shopNames: { code: string; name: string; keywords: string[] }[]
): Promise<ParsedRFQDetails> {
  const client = getClient();

  const shopDescriptions = shopNames
    .map(
      (s) =>
        `- "${s.name}" (code: "${s.code}") — keywords: ${s.keywords.join(", ")}`
    )
    .join("\n");

  const response = await client.messages.create({
    model: "claude-sonnet-4-5-20250929",
    max_tokens: 1500,
    messages: [
      {
        role: "user",
        content: `You are an expert print shop sales assistant. Analyze this incoming RFQ (Request for Quote) email and extract all relevant details for quoting a print job.

SHOPS:
${shopDescriptions}

EMAIL SUBJECT: ${subject}
EMAIL BODY:
${body}

Respond with a JSON object (no markdown, just raw JSON) with these fields:
{
  "projectType": "type of print project (e.g., business cards, brochures, banners, etc.)",
  "quantity": number or null,
  "size": "dimensions if mentioned",
  "paperStock": "paper type if mentioned",
  "colors": "color spec if mentioned (e.g., 4/4, full color, B&W)",
  "finishing": ["array of finishing options mentioned like lamination, binding, etc."],
  "turnaround": "delivery timeline if mentioned",
  "budget": "budget if mentioned",
  "specialInstructions": "any special notes",
  "missingInfo": ["list of critical missing information needed to create an accurate quote"],
  "suggestedQuestions": ["list of professional questions to ask the customer to gather missing info, phrased in a friendly sales-oriented way"],
  "detectedShop": "the shop code this RFQ is most likely for based on context, or null if unclear",
  "confidence": 0.0 to 1.0 confidence score for the shop detection
}`,
      },
    ],
  });

  try {
    const text =
      response.content[0].type === "text" ? response.content[0].text : "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON found in AI response");
    return JSON.parse(jsonMatch[0]) as ParsedRFQDetails;
  } catch (error) {
    console.error("[AI] Failed to parse RFQ response:", error);
    return {
      missingInfo: ["Failed to parse - manual review needed"],
      suggestedQuestions: [],
      confidence: 0,
    };
  }
}

export async function generateAutoReply(
  customerName: string,
  projectDetails: ParsedRFQDetails,
  shopName: string,
  questions: string[]
): Promise<string> {
  const client = getClient();

  const response = await client.messages.create({
    model: "claude-sonnet-4-5-20250929",
    max_tokens: 1500,
    messages: [
      {
        role: "user",
        content: `You are a friendly, professional print shop sales representative for "${shopName}". Write a reply email to a customer named "${customerName}" who submitted a quote request.

PROJECT DETAILS WE KNOW:
${JSON.stringify(projectDetails, null, 2)}

QUESTIONS WE NEED ANSWERED:
${questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}

Write a warm, professional email that:
1. Thanks them for reaching out
2. Shows you understand their project (reference specific details)
3. Asks the follow-up questions naturally woven into the conversation
4. Conveys enthusiasm about helping with their project
5. Mentions you'll have a quote ready quickly once you have the details
6. Keeps it concise but personable

Return ONLY the email HTML body (no subject line, no greeting preamble). Use simple, clean HTML formatting. The email should start with a greeting.`,
      },
    ],
  });

  const text =
    response.content[0].type === "text" ? response.content[0].text : "";
  return text.replace(/```html\n?/g, "").replace(/```\n?/g, "").trim();
}

export async function classifyIncomingEmail(
  subject: string,
  body: string
): Promise<{ isRFQ: boolean; confidence: number; reason: string }> {
  const client = getClient();

  const response = await client.messages.create({
    model: "claude-sonnet-4-5-20250929",
    max_tokens: 300,
    messages: [
      {
        role: "user",
        content: `Classify whether this email is a Request for Quote (RFQ) for print services. An RFQ is someone asking for pricing, a quote, or wanting to order print work.

Subject: ${subject}
Body: ${body}

Respond with JSON only:
{"isRFQ": true/false, "confidence": 0.0-1.0, "reason": "brief explanation"}`,
      },
    ],
  });

  try {
    const text =
      response.content[0].type === "text" ? response.content[0].text : "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON");
    return JSON.parse(jsonMatch[0]);
  } catch {
    return { isRFQ: false, confidence: 0, reason: "Failed to classify" };
  }
}
