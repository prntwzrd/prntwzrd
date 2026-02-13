import type { ParsedRFQDetails } from "./types";

interface PrintSmithCustomer {
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  company?: string;
  phone?: string;
  address?: string;
}

interface PrintSmithEstimate {
  id: string;
  estimateNumber: string;
  status: string;
  customer: PrintSmithCustomer;
  description?: string;
}

export class PrintSmithClient {
  private baseUrl: string;
  private apiKey: string;

  constructor(baseUrl: string, apiKey: string) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.apiKey = apiKey;
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown
  ): Promise<T> {
    const options: RequestInit = {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
        Accept: "application/json",
      },
    };
    if (body) {
      options.body = JSON.stringify(body);
    }
    const response = await fetch(`${this.baseUrl}${path}`, options);

    if (!response.ok) {
      const text = await response.text();
      throw new Error(
        `PrintSmith API error ${response.status}: ${text}`
      );
    }

    return response.json() as Promise<T>;
  }

  async findOrCreateCustomer(
    email: string,
    name: string,
    company?: string,
    phone?: string
  ): Promise<PrintSmithCustomer> {
    // Try to find existing customer by email
    try {
      const results = await this.request<{ data: PrintSmithCustomer[] }>(
        "GET",
        `/customers?email=${encodeURIComponent(email)}`
      );
      if (results.data && results.data.length > 0) {
        return results.data[0];
      }
    } catch {
      // Customer not found, create new one
    }

    const nameParts = name.split(" ");
    const firstName = nameParts[0] || name;
    const lastName = nameParts.slice(1).join(" ") || "";

    const customer = await this.request<PrintSmithCustomer>("POST", "/customers", {
      firstName,
      lastName,
      email,
      company,
      phone,
    });

    return customer;
  }

  async createEstimate(
    customer: PrintSmithCustomer,
    details: ParsedRFQDetails,
    description: string
  ): Promise<PrintSmithEstimate> {
    const estimateData = {
      customerId: customer.id,
      description,
      notes: this.buildEstimateNotes(details),
      lineItems: details.projectType
        ? [
            {
              description: details.projectType,
              quantity: details.quantity || 0,
              notes: [
                details.size && `Size: ${details.size}`,
                details.paperStock && `Stock: ${details.paperStock}`,
                details.colors && `Colors: ${details.colors}`,
                details.finishing?.length &&
                  `Finishing: ${details.finishing.join(", ")}`,
                details.turnaround && `Turnaround: ${details.turnaround}`,
                details.specialInstructions &&
                  `Special: ${details.specialInstructions}`,
              ]
                .filter(Boolean)
                .join("\n"),
            },
          ]
        : [],
    };

    return this.request<PrintSmithEstimate>("POST", "/estimates", estimateData);
  }

  async getEstimate(estimateId: string): Promise<PrintSmithEstimate> {
    return this.request<PrintSmithEstimate>("GET", `/estimates/${estimateId}`);
  }

  private buildEstimateNotes(details: ParsedRFQDetails): string {
    const lines: string[] = ["=== AUTO-GENERATED FROM RFQ ==="];
    if (details.projectType) lines.push(`Project: ${details.projectType}`);
    if (details.quantity) lines.push(`Qty: ${details.quantity}`);
    if (details.size) lines.push(`Size: ${details.size}`);
    if (details.paperStock) lines.push(`Stock: ${details.paperStock}`);
    if (details.colors) lines.push(`Colors: ${details.colors}`);
    if (details.finishing?.length)
      lines.push(`Finishing: ${details.finishing.join(", ")}`);
    if (details.turnaround) lines.push(`Turnaround: ${details.turnaround}`);
    if (details.budget) lines.push(`Budget: ${details.budget}`);
    if (details.specialInstructions)
      lines.push(`Notes: ${details.specialInstructions}`);
    if (details.missingInfo.length > 0) {
      lines.push("");
      lines.push("MISSING INFO:");
      details.missingInfo.forEach((info) => lines.push(`  - ${info}`));
    }
    return lines.join("\n");
  }
}

export function getPrintSmithClient(
  url?: string | null,
  apiKey?: string | null
): PrintSmithClient | null {
  if (!url || !apiKey) return null;
  return new PrintSmithClient(url, apiKey);
}
