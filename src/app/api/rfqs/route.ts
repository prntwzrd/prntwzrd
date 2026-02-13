import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const shopId = searchParams.get("shopId");
  const status = searchParams.get("status");
  const search = searchParams.get("search");

  const where: Record<string, unknown> = {};
  if (shopId) where.shopId = shopId;
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { subject: { contains: search } },
      { senderEmail: { contains: search } },
      { senderName: { contains: search } },
      { body: { contains: search } },
    ];
  }

  const rfqs = await prisma.rFQ.findMany({
    where,
    include: {
      shop: { select: { id: true, name: true, code: true } },
      customer: true,
      activities: { orderBy: { createdAt: "desc" }, take: 5 },
    },
    orderBy: { receivedAt: "desc" },
  });

  return NextResponse.json(rfqs);
}
