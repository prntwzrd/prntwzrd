import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ensureShopsExist } from "@/lib/shop-config";

export async function GET() {
  await ensureShopsExist();

  const shops = await prisma.printShop.findMany({
    select: {
      id: true,
      name: true,
      code: true,
      email: true,
      address: true,
      phone: true,
      printSmithUrl: true,
      _count: { select: { rfqs: true } },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(shops);
}
