import { NextRequest, NextResponse } from "next/server";
import { createPrintSmithEstimate } from "@/lib/rfq-processor";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const result = await createPrintSmithEstimate(id);

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({
    success: true,
    estimateId: result.estimateId,
  });
}
