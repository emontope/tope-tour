// Tope Tour — Production seed (admin account + settings only)
// NO demo users, NO demo tournaments, NO fake data.
// Only the permanent superadmin account + app configuration settings.

import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/server-utils";
import { generateReferralCode } from "../src/lib/server-utils";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Tope Tour production data (admin + settings only)...");

  // Clean all tables (order matters due to FKs)
  await prisma.referralEarning.deleteMany();
  await prisma.referral.deleteMany();
  await prisma.adminLog.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.redeemUsage.deleteMany();
  await prisma.redeemCode.deleteMany();
  await prisma.promoCode.deleteMany();
  await prisma.mail.deleteMany();
  await prisma.registration.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.tournament.deleteMany();
  await prisma.banner.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.user.deleteMany();

  // ===== Permanent Super Admin =====
  const admin = await prisma.user.create({
    data: {
      ttid: "TT-ADMIN01",
      name: "Tope Admin",
      username: "admin",
      email: "mdazizsim4@gmail.com",
      passwordHash: hashPassword("siam@123"),
      phone: "01812345678",
      balance: 0,
      proStatus: "max",
      proExpiry: new Date("2027-12-31"),
      role: "superadmin",
      referralCode: "REF-ADMIN",
    },
  });
  console.log("  ✓ Super admin created:", admin.email);

  // ===== App Configuration Settings =====
  await prisma.setting.createMany({
    data: [
      { id: "bkashNumber", value: "01812345678" },
      { id: "nagadNumber", value: "01987654321" },
      { id: "telegramUrl", value: "https://t.me/topetour" },
      { id: "facebookUrl", value: "https://fb.com/topetour" },
      { id: "minDeposit", value: "20" },
      { id: "minWithdraw", value: "50" },
      { id: "proPrice", value: "500" },
      { id: "maxPrice", value: "1000" },
      { id: "maintenanceMode", value: "false" },
      { id: "maintenanceMessage", value: "" },
      { id: "announcement", value: "Welcome to Tope Tour! Join tournaments and win prizes." },
      { id: "announcementActive", value: "true" },
    ],
  });
  console.log("  ✓ App settings created");

  console.log("\n✅ Production seed complete!");
  console.log("Admin login:");
  console.log("  Email:    mdazizsim4@gmail.com");
  console.log("  Password: siam@123");
  console.log("\nNo demo users or fake data. Only real users will exist.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
