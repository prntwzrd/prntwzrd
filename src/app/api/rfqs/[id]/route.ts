import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const rfq = await prisma.rFQ.findUnique({
    where: { id },
    include: {
      shop: true,
      customer: true,
      activities: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!rfq) {
    return NextResponse.json({ error: "RFQ not found" }, { status: 404 });
  }

  return NextResponse.json(rfq);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const rfq = await prisma.rFQ.update({
    where: { id },
    data: body,
    include: {
      shop: { select: { id: true, name: true, code: true } },
      customer: true,
    },
  });

  if (body.status) {
    await prisma.activity.create({
      data: {
        type: "status_change",
        message: `Status updated to ${body.status}`,
        rfqId: id,
      },
    });
  }

  return NextResponse.json(rfq);
}
