import { prisma } from "./db";
import type { ShopConfig } from "./types";

function getEnvShopConfig(prefix: string): ShopConfig | null {
  const name = process.env[`${prefix}_NAME`];
  const code = process.env[`${prefix}_CODE`];
  const email = process.env[`${prefix}_EMAIL`];

  if (!name || !code || !email) return null;

  return {
    name,
    code,
    email,
    imapHost: process.env[`${prefix}_IMAP_HOST`] || "",
    imapPort: parseInt(process.env[`${prefix}_IMAP_PORT`] || "993"),
    imapUser: process.env[`${prefix}_IMAP_USER`] || "",
    imapPass: process.env[`${prefix}_IMAP_PASS`] || "",
    smtpHost: process.env[`${prefix}_SMTP_HOST`] || "",
    smtpPort: parseInt(process.env[`${prefix}_SMTP_PORT`] || "587"),
    smtpUser: process.env[`${prefix}_SMTP_USER`] || "",
    smtpPass: process.env[`${prefix}_SMTP_PASS`] || "",
    printSmithUrl: process.env[`${prefix}_PRINTSMITH_URL`] || undefined,
    printSmithApiKey: process.env[`${prefix}_PRINTSMITH_API_KEY`] || undefined,
    keywords: (process.env[`${prefix}_KEYWORDS`] || "")
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean),
  };
}

export async function ensureShopsExist(): Promise<void> {
  const configs = [
    getEnvShopConfig("SHOP1"),
    getEnvShopConfig("SHOP2"),
  ].filter(Boolean) as ShopConfig[];

  for (const config of configs) {
    const existing = await prisma.printShop.findUnique({
      where: { code: config.code },
    });

    if (!existing) {
      await prisma.printShop.create({
        data: {
          name: config.name,
          code: config.code,
          email: config.email,
          imapHost: config.imapHost,
          imapPort: config.imapPort,
          imapUser: config.imapUser,
          imapPass: config.imapPass,
          smtpHost: config.smtpHost,
          smtpPort: config.smtpPort,
          smtpUser: config.smtpUser,
          smtpPass: config.smtpPass,
          printSmithUrl: config.printSmithUrl,
          printSmithApiKey: config.printSmithApiKey,
          keywords: config.keywords.join(","),
        },
      });
    } else {
      await prisma.printShop.update({
        where: { id: existing.id },
        data: {
          name: config.name,
          email: config.email,
          imapHost: config.imapHost,
          imapPort: config.imapPort,
          imapUser: config.imapUser,
          imapPass: config.imapPass,
          smtpHost: config.smtpHost,
          smtpPort: config.smtpPort,
          smtpUser: config.smtpUser,
          smtpPass: config.smtpPass,
          printSmithUrl: config.printSmithUrl,
          printSmithApiKey: config.printSmithApiKey,
          keywords: config.keywords.join(","),
        },
      });
    }
  }
}

export async function getShops() {
  return prisma.printShop.findMany({ orderBy: { name: "asc" } });
}
