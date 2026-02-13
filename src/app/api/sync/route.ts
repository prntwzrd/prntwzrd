import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fetchNewEmails } from "@/lib/email-service";
import { processNewEmail, checkForSentEstimates } from "@/lib/rfq-processor";
import { ensureShopsExist } from "@/lib/shop-config";

export async function POST() {
  await ensureShopsExist();

  const shops = await prisma.printShop.findMany();
  const results: {
    shopId: string;
    shopName: string;
    newRFQs: number;
    sentEstimates: number;
    errors: string[];
  }[] = [];

  for (const shop of shops) {
    const shopResult = {
      shopId: shop.id,
      shopName: shop.name,
      newRFQs: 0,
      sentEstimates: 0,
      errors: [] as string[],
    };

    if (!shop.imapHost || !shop.imapUser) {
      shopResult.errors.push("IMAP not configured");
      results.push(shopResult);
      continue;
    }

    try {
      // Fetch new emails
      const emails = await fetchNewEmails(shop.id, {
        host: shop.imapHost,
        port: shop.imapPort,
        user: shop.imapUser,
        pass: shop.imapPass,
      });

      // Process each new email
      for (const email of emails) {
        try {
          const rfqId = await processNewEmail(shop.id, {
            messageId: email.messageId,
            from: email.from,
            subject: email.subject,
            text: email.text,
            date: email.date,
            inReplyTo: email.inReplyTo,
          });

          if (rfqId) shopResult.newRFQs++;
        } catch (error) {
          shopResult.errors.push(
            `Failed to process email ${email.messageId}: ${
              error instanceof Error ? error.message : "Unknown"
            }`
          );
        }
      }

      // Check for sent estimates
      try {
        shopResult.sentEstimates = await checkForSentEstimates(shop.id);
      } catch (error) {
        shopResult.errors.push(
          `Failed to check sent folder: ${
            error instanceof Error ? error.message : "Unknown"
          }`
        );
      }
    } catch (error) {
      shopResult.errors.push(
        `Sync failed: ${error instanceof Error ? error.message : "Unknown"}`
      );
    }

    results.push(shopResult);
  }

  return NextResponse.json({
    syncedAt: new Date().toISOString(),
    results,
  });
}
