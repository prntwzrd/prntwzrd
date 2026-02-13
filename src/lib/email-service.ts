import { ImapFlow } from "imapflow";
import nodemailer from "nodemailer";
import { prisma } from "./db";

interface EmailMessage {
  uid: number;
  messageId: string;
  from: { name?: string; address: string };
  to: { name?: string; address: string }[];
  subject: string;
  text: string;
  html?: string;
  date: Date;
  inReplyTo?: string;
  references?: string[];
}

export async function fetchNewEmails(
  shopId: string,
  config: {
    host: string;
    port: number;
    user: string;
    pass: string;
  }
): Promise<EmailMessage[]> {
  const syncRecord = await prisma.emailSync.findFirst({
    where: { shopId, folder: "INBOX" },
  });

  const lastUid = syncRecord?.lastUid ?? 0;

  const client = new ImapFlow({
    host: config.host,
    port: config.port,
    secure: config.port === 993,
    auth: { user: config.user, pass: config.pass },
    logger: false,
  });

  const messages: EmailMessage[] = [];

  try {
    await client.connect();
    const lock = await client.getMailboxLock("INBOX");

    try {
      const searchRange = lastUid > 0 ? `${lastUid + 1}:*` : "1:*";

      for await (const message of client.fetch(searchRange, {
        uid: true,
        envelope: true,
        source: false,
        bodyStructure: true,
        headers: ["in-reply-to", "references"],
      })) {
        if (message.uid <= lastUid) continue;

        let textContent = "";
        try {
          const bodyPart = await client.download(String(message.uid), "1", {
            uid: true,
          });
          const chunks: Buffer[] = [];
          for await (const chunk of bodyPart.content) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          textContent = Buffer.concat(chunks).toString("utf-8");
        } catch {
          textContent = "(Could not retrieve body)";
        }

        const envelope = message.envelope;
        if (!envelope) continue;
        messages.push({
          uid: message.uid,
          messageId: envelope.messageId || `unknown-${message.uid}`,
          from: {
            name: envelope.from?.[0]?.name || undefined,
            address: envelope.from?.[0]?.address || "unknown",
          },
          to: ((envelope.to || []) as { name?: string; address?: string }[]).map((t) => ({
            name: t.name || undefined,
            address: t.address || "unknown",
          })),
          subject: envelope.subject || "(no subject)",
          text: textContent,
          date: envelope.date ? new Date(envelope.date) : new Date(),
          inReplyTo: envelope.inReplyTo || undefined,
          references: [],
        });
      }

      if (messages.length > 0) {
        const maxUid = Math.max(...messages.map((m) => m.uid));
        if (syncRecord) {
          await prisma.emailSync.update({
            where: { id: syncRecord.id },
            data: { lastUid: maxUid, lastSyncAt: new Date() },
          });
        } else {
          await prisma.emailSync.create({
            data: { shopId, lastUid: maxUid, folder: "INBOX" },
          });
        }
      }
    } finally {
      lock.release();
    }

    await client.logout();
  } catch (error) {
    console.error(`[Email] Failed to fetch emails for shop ${shopId}:`, error);
    try {
      await client.logout();
    } catch {
      // ignore logout errors
    }
  }

  return messages;
}

export async function checkSentFolder(
  config: {
    host: string;
    port: number;
    user: string;
    pass: string;
  },
  sinceDate: Date
): Promise<EmailMessage[]> {
  const client = new ImapFlow({
    host: config.host,
    port: config.port,
    secure: config.port === 993,
    auth: { user: config.user, pass: config.pass },
    logger: false,
  });

  const messages: EmailMessage[] = [];

  try {
    await client.connect();

    const sentFolders = ["[Gmail]/Sent Mail", "Sent", "INBOX.Sent", "Sent Items"];
    let sentFolder: string | null = null;

    for (const folder of sentFolders) {
      try {
        await client.getMailboxLock(folder);
        sentFolder = folder;
        break;
      } catch {
        continue;
      }
    }

    if (!sentFolder) {
      await client.logout();
      return messages;
    }

    const lock = await client.getMailboxLock(sentFolder);
    try {
      for await (const message of client.fetch(
        { since: sinceDate },
        {
          uid: true,
          envelope: true,
          headers: ["in-reply-to", "references"],
        }
      )) {
        const envelope = message.envelope;
        if (!envelope) continue;
        messages.push({
          uid: message.uid,
          messageId: envelope.messageId || `sent-${message.uid}`,
          from: {
            name: envelope.from?.[0]?.name || undefined,
            address: envelope.from?.[0]?.address || "unknown",
          },
          to: ((envelope.to || []) as { name?: string; address?: string }[]).map((t) => ({
            name: t.name || undefined,
            address: t.address || "unknown",
          })),
          subject: envelope.subject || "(no subject)",
          text: "",
          date: envelope.date ? new Date(envelope.date) : new Date(),
          inReplyTo: envelope.inReplyTo || undefined,
        });
      }
    } finally {
      lock.release();
    }

    await client.logout();
  } catch (error) {
    console.error("[Email] Failed to check sent folder:", error);
    try {
      await client.logout();
    } catch {
      // ignore
    }
  }

  return messages;
}

export async function sendEmail(
  config: {
    host: string;
    port: number;
    user: string;
    pass: string;
    fromName: string;
    fromEmail: string;
  },
  to: string,
  subject: string,
  htmlBody: string,
  inReplyTo?: string,
  references?: string
): Promise<{ messageId: string } | null> {
  try {
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      auth: { user: config.user, pass: config.pass },
    });

    const result = await transporter.sendMail({
      from: `"${config.fromName}" <${config.fromEmail}>`,
      to,
      subject,
      html: htmlBody,
      ...(inReplyTo && { inReplyTo, references: references || inReplyTo }),
    });

    return { messageId: result.messageId };
  } catch (error) {
    console.error("[Email] Failed to send email:", error);
    return null;
  }
}
