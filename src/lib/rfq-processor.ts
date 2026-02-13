import { prisma } from "./db";
import { classifyIncomingEmail, parseRFQ, generateAutoReply } from "./ai-service";
import { sendEmail } from "./email-service";
import { getPrintSmithClient } from "./printsmith-service";
import type { ParsedRFQDetails } from "./types";

export async function processNewEmail(
  shopId: string,
  email: {
    messageId: string;
    from: { name?: string; address: string };
    subject: string;
    text: string;
    date: Date;
    inReplyTo?: string;
  }
): Promise<string | null> {
  // Check if this is a reply to an existing RFQ thread
  if (email.inReplyTo) {
    const existingRFQ = await prisma.rFQ.findFirst({
      where: {
        OR: [
          { messageId: email.inReplyTo },
          { threadId: email.inReplyTo },
        ],
      },
    });

    if (existingRFQ) {
      await handleCustomerReply(existingRFQ.id, email.text);
      return existingRFQ.id;
    }
  }

  // Classify if this is an RFQ
  const classification = await classifyIncomingEmail(email.subject, email.text);

  if (!classification.isRFQ || classification.confidence < 0.5) {
    return null;
  }

  // Find or create customer
  let customer = await prisma.customer.findUnique({
    where: { email: email.from.address },
  });

  if (!customer) {
    customer = await prisma.customer.create({
      data: {
        name: email.from.name || email.from.address.split("@")[0],
        email: email.from.address,
      },
    });
  }

  // Create RFQ record
  const rfq = await prisma.rFQ.create({
    data: {
      subject: email.subject,
      body: email.text,
      senderEmail: email.from.address,
      senderName: email.from.name,
      receivedAt: email.date,
      messageId: email.messageId,
      status: "parsing",
      shopId,
      customerId: customer.id,
    },
  });

  await prisma.activity.create({
    data: {
      type: "rfq_received",
      message: `New RFQ received from ${email.from.name || email.from.address}`,
      rfqId: rfq.id,
    },
  });

  // Parse the RFQ with AI
  try {
    const shops = await prisma.printShop.findMany();
    const shopConfigs = shops.map((s) => ({
      code: s.code,
      name: s.name,
      keywords: s.keywords.split(",").filter(Boolean),
    }));

    const parsed = await parseRFQ(email.subject, email.text, shopConfigs);

    // If AI detected a different shop, update if confidence is high
    let resolvedShopId = shopId;
    if (parsed.detectedShop) {
      const detectedShop = shops.find((s) => s.code === parsed.detectedShop);
      if (detectedShop && parsed.confidence > 0.7) {
        resolvedShopId = detectedShop.id;
      }
    }

    await prisma.rFQ.update({
      where: { id: rfq.id },
      data: {
        parsedDetails: JSON.stringify(parsed),
        confidence: parsed.confidence,
        shopId: resolvedShopId,
        status:
          parsed.suggestedQuestions.length > 0
            ? "questions_sent"
            : "ready_to_estimate",
      },
    });

    await prisma.activity.create({
      data: {
        type: "ai_parsed",
        message: `AI analyzed RFQ: ${parsed.projectType || "Unknown project type"}`,
        metadata: JSON.stringify(parsed),
        rfqId: rfq.id,
      },
    });

    // Send auto-reply with questions if needed
    if (parsed.suggestedQuestions.length > 0) {
      await sendAutoReply(rfq.id, resolvedShopId, parsed, email);
    }

    return rfq.id;
  } catch (error) {
    console.error("[Processor] Failed to parse RFQ:", error);
    await prisma.rFQ.update({
      where: { id: rfq.id },
      data: { status: "new" },
    });
    return rfq.id;
  }
}

async function sendAutoReply(
  rfqId: string,
  shopId: string,
  parsed: ParsedRFQDetails,
  originalEmail: {
    messageId: string;
    from: { name?: string; address: string };
    subject: string;
  }
): Promise<void> {
  const shop = await prisma.printShop.findUnique({ where: { id: shopId } });
  if (!shop) return;

  try {
    const replyHtml = await generateAutoReply(
      originalEmail.from.name || "there",
      parsed,
      shop.name,
      parsed.suggestedQuestions
    );

    const result = await sendEmail(
      {
        host: shop.smtpHost,
        port: shop.smtpPort,
        user: shop.smtpUser,
        pass: shop.smtpPass,
        fromName: shop.name,
        fromEmail: shop.email,
      },
      originalEmail.from.address,
      `Re: ${originalEmail.subject}`,
      replyHtml,
      originalEmail.messageId
    );

    if (result) {
      await prisma.rFQ.update({
        where: { id: rfqId },
        data: {
          questionsAsked: JSON.stringify(parsed.suggestedQuestions),
          status: "awaiting_reply",
          threadId: originalEmail.messageId,
        },
      });

      await prisma.activity.create({
        data: {
          type: "auto_reply_sent",
          message: `Auto-reply sent with ${parsed.suggestedQuestions.length} follow-up questions`,
          rfqId,
        },
      });
    }
  } catch (error) {
    console.error("[Processor] Failed to send auto-reply:", error);
    await prisma.activity.create({
      data: {
        type: "error",
        message: `Failed to send auto-reply: ${error instanceof Error ? error.message : "Unknown error"}`,
        rfqId,
      },
    });
  }
}

async function handleCustomerReply(
  rfqId: string,
  replyText: string
): Promise<void> {
  const rfq = await prisma.rFQ.findUnique({ where: { id: rfqId } });
  if (!rfq) return;

  const existingReplies = rfq.customerReplies
    ? JSON.parse(rfq.customerReplies)
    : [];
  existingReplies.push({
    text: replyText,
    receivedAt: new Date().toISOString(),
  });

  await prisma.rFQ.update({
    where: { id: rfqId },
    data: {
      customerReplies: JSON.stringify(existingReplies),
      status: "ready_to_estimate",
    },
  });

  await prisma.activity.create({
    data: {
      type: "customer_reply",
      message: "Customer replied to follow-up questions",
      rfqId,
    },
  });
}

export async function createPrintSmithEstimate(rfqId: string): Promise<{
  success: boolean;
  estimateId?: string;
  error?: string;
}> {
  const rfq = await prisma.rFQ.findUnique({
    where: { id: rfqId },
    include: { shop: true, customer: true },
  });

  if (!rfq || !rfq.shop) {
    return { success: false, error: "RFQ or shop not found" };
  }

  const psClient = getPrintSmithClient(
    rfq.shop.printSmithUrl,
    rfq.shop.printSmithApiKey
  );

  if (!psClient) {
    return { success: false, error: "PrintSmith not configured for this shop" };
  }

  const parsed: ParsedRFQDetails = rfq.parsedDetails
    ? JSON.parse(rfq.parsedDetails)
    : { missingInfo: [], suggestedQuestions: [], confidence: 0 };

  try {
    const psCustomer = await psClient.findOrCreateCustomer(
      rfq.senderEmail,
      rfq.senderName || rfq.senderEmail.split("@")[0],
      rfq.customer?.company || undefined,
      rfq.customer?.phone || undefined
    );

    const estimate = await psClient.createEstimate(
      psCustomer,
      parsed,
      `RFQ: ${rfq.subject}`
    );

    await prisma.rFQ.update({
      where: { id: rfqId },
      data: {
        printSmithId: estimate.id,
        estimateId: estimate.estimateNumber,
        status: "estimate_created",
      },
    });

    await prisma.activity.create({
      data: {
        type: "estimate_created",
        message: `PrintSmith estimate #${estimate.estimateNumber} created`,
        metadata: JSON.stringify(estimate),
        rfqId,
      },
    });

    return { success: true, estimateId: estimate.estimateNumber };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : "Unknown error";
    await prisma.activity.create({
      data: {
        type: "error",
        message: `Failed to create PrintSmith estimate: ${errMsg}`,
        rfqId,
      },
    });
    return { success: false, error: errMsg };
  }
}

export async function checkForSentEstimates(shopId: string): Promise<number> {
  const rfqs = await prisma.rFQ.findMany({
    where: {
      shopId,
      status: "estimate_created",
      senderEmail: { not: "" },
    },
    include: { shop: true },
  });

  if (rfqs.length === 0) return 0;

  const shop = rfqs[0].shop;
  const { checkSentFolder } = await import("./email-service");

  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const sentEmails = await checkSentFolder(
    {
      host: shop.imapHost,
      port: shop.imapPort,
      user: shop.imapUser,
      pass: shop.imapPass,
    },
    oneDayAgo
  );

  let updatedCount = 0;

  for (const rfq of rfqs) {
    const matchingSent = sentEmails.find(
      (sent) =>
        sent.to.some(
          (t) => t.address.toLowerCase() === rfq.senderEmail.toLowerCase()
        ) &&
        (sent.subject.toLowerCase().includes("estimate") ||
          sent.subject.toLowerCase().includes("quote") ||
          sent.subject.toLowerCase().includes(rfq.subject.toLowerCase()))
    );

    if (matchingSent) {
      await prisma.rFQ.update({
        where: { id: rfq.id },
        data: { status: "estimate_sent" },
      });

      await prisma.activity.create({
        data: {
          type: "estimate_sent",
          message: `Estimate email detected as sent to ${rfq.senderEmail}`,
          rfqId: rfq.id,
        },
      });

      updatedCount++;
    }
  }

  return updatedCount;
}
