import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const shopId = request.nextUrl.searchParams.get("shopId");
  const where = shopId ? { shopId } : {};

  const [
    totalRFQs,
    newCount,
    parsingCount,
    awaitingReplyCount,
    readyCount,
    estimateCreatedCount,
    estimateSentCount,
    wonCount,
    lostCount,
    recentActivities,
  ] = await Promise.all([
    prisma.rFQ.count({ where }),
    prisma.rFQ.count({ where: { ...where, status: "new" } }),
    prisma.rFQ.count({ where: { ...where, status: "parsing" } }),
    prisma.rFQ.count({
      where: {
        ...where,
        status: { in: ["questions_sent", "awaiting_reply"] },
      },
    }),
    prisma.rFQ.count({ where: { ...where, status: "ready_to_estimate" } }),
    prisma.rFQ.count({ where: { ...where, status: "estimate_created" } }),
    prisma.rFQ.count({ where: { ...where, status: "estimate_sent" } }),
    prisma.rFQ.count({ where: { ...where, status: "won" } }),
    prisma.rFQ.count({ where: { ...where, status: "lost" } }),
    prisma.activity.findMany({
      where: shopId ? { rfq: { shopId } } : {},
      include: { rfq: { select: { id: true, subject: true, senderName: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const activeCount =
    newCount + parsingCount + awaitingReplyCount + readyCount + estimateCreatedCount;

  return NextResponse.json({
    total: totalRFQs,
    active: activeCount,
    new: newCount,
    parsing: parsingCount,
    awaitingReply: awaitingReplyCount,
    readyToEstimate: readyCount,
    estimateCreated: estimateCreatedCount,
    estimateSent: estimateSentCount,
    won: wonCount,
    lost: lostCount,
    winRate:
      wonCount + lostCount > 0
        ? Math.round((wonCount / (wonCount + lostCount)) * 100)
        : 0,
    recentActivities,
  });
}
