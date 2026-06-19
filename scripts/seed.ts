// Tope Tour — Seed script (run once to populate demo data)

import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/server-utils";

const prisma = new PrismaClient();

const TT = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let id = "TT-";
  for (let i = 0; i < 6; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return id;
};

const RC = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "REF-";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
};

async function main() {
  console.log("🌱 Seeding Tope Tour demo data...");

  // Clean (order matters due to FKs)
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

  // ===== Users =====
  const admin = await prisma.user.create({
    data: {
      ttid: "TT-ADMIN01",
      name: "Tope Admin",
      username: "admin",
      email: "mdazizsim4@gmail.com",
      passwordHash: hashPassword("siam@123"),
      referralCode: "REF-ADMIN",
      phone: "01812345678",
      balance: 100000,
      proStatus: "max",
      proExpiry: new Date("2027-12-31"),
      role: "superadmin",
    },
  });

  const player1 = await prisma.user.create({
    data: {
      ttid: "TT-ABC123",
      name: "John Doe",
      username: "johndoe",
      email: "player@demo.com",
      passwordHash: hashPassword("demo123"),
      referralCode: "REF-JOHN1",
      phone: "01712345678",
      balance: 5250,
      proStatus: "max",
      proExpiry: new Date("2026-08-30"),
      role: "player",
      totalMatches: 5,
      totalScore: 5600,
    },
  });

  const player2 = await prisma.user.create({
    data: {
      ttid: "TT-XYZ789",
      name: "Jane Smith",
      username: "janesmith",
      email: "player2@demo.com",
      passwordHash: hashPassword("demo123"),
      referralCode: "REF-JANE2",
      phone: "01912345678",
      balance: 1500,
      proStatus: "free",
      role: "player",
      totalMatches: 2,
      totalScore: 4800,
    },
  });

  const player3 = await prisma.user.create({
    data: {
      ttid: "TT-PRO456",
      name: "Pro Player",
      username: "proplayer",
      email: "pro@demo.com",
      passwordHash: hashPassword("demo123"),
      referralCode: "REF-PRO45",
      phone: "01512345678",
      balance: 3200,
      proStatus: "pro",
      proExpiry: new Date("2026-09-15"),
      role: "player",
      totalMatches: 8,
      totalScore: 5200,
    },
  });

  // Extra users for leaderboard
  const extraUsers: any[] = [];
  const names = [
    "Rakib Hasan", "Sakib Khan", "Tanvir Ahmed", "Nayeem Islam",
    "Fahim Rahman", "Rifat Hossain", "Sumaiya Akter", "Arifin Shuvo",
    "Mehedi Hasan", "Sabbir Rahman", "Nirob Barua", "Rakibul Islam",
  ];
  for (let i = 0; i < names.length; i++) {
    const u = await prisma.user.create({
      data: {
        ttid: TT(),
        name: names[i],
        username: `user${i + 4}`,
        email: `user${i + 4}@demo.com`,
        passwordHash: hashPassword("demo123"),
        referralCode: RC(),
        // First 3 extra users were referred by player1 (John Doe)
        referredByCode: i < 3 ? player1.referralCode : i < 6 ? player3.referralCode : null,
        balance: 500 + Math.floor(Math.random() * 3000),
        proStatus: i % 3 === 0 ? "pro" : "free",
        proExpiry: i % 3 === 0 ? new Date("2026-12-31") : null,
        role: "player",
        totalMatches: Math.floor(Math.random() * 20),
        totalScore: Math.floor(Math.random() * 4000) + 1000,
      },
    });
    extraUsers.push(u);
  }

  // ===== Referral relationships =====
  // Create referral records for the users who were referred
  for (let i = 0; i < 6 && i < extraUsers.length; i++) {
    const referrer = i < 3 ? player1 : player3;
    await prisma.referral.create({
      data: {
        referrerId: referrer.id,
        referredUserId: extraUsers[i].id,
        referralCode: referrer.referralCode,
        rewardGiven: false,
      },
    });
  }

  // ===== Tournaments =====
  const now = new Date();
  const day = 24 * 60 * 60 * 1000;

  const t1 = await prisma.tournament.create({
    data: {
      name: "Bermuda Battle Royale",
      description: "Epic 50-player BR on Bermuda. May the best survive!",
      type: "BR",
      map: "Bermuda",
      startDate: new Date(now.getTime() + 2 * day),
      prizePool: 10000,
      entryFee: 500,
      totalSlots: 50,
      filledSlots: 25,
      status: "upcoming",
      roomId: "ROOM12345",
      roomPassword: "PASS54321",
      createdBy: admin.id,
    },
  });

  const t2 = await prisma.tournament.create({
    data: {
      name: "Purgatory Clash Squad",
      description: "4v4 CS showdown on Purgatory. Squad up!",
      type: "CS",
      map: "Purgatory",
      startDate: new Date(now.getTime() + 1 * day),
      prizePool: 5000,
      entryFee: 300,
      totalSlots: 30,
      filledSlots: 10,
      status: "active",
      roomId: "CSROOM99",
      roomPassword: "CSPASS99",
      createdBy: admin.id,
    },
  });

  const t3 = await prisma.tournament.create({
    data: {
      name: "Kalahari Lone Wolf",
      description: "1v1 LW arena. Pure skill, no squad.",
      type: "LW",
      map: "Kalahari",
      startDate: new Date(now.getTime() + 3 * day),
      prizePool: 3000,
      entryFee: 200,
      totalSlots: 16,
      filledSlots: 4,
      status: "upcoming",
      roomId: "LWROOM7",
      roomPassword: "LWPASS7",
      createdBy: admin.id,
    },
  });

  const t4 = await prisma.tournament.create({
    data: {
      name: "Alpine 1v1 Duel",
      description: "1v1 duel on Alpine. Head-to-head.",
      type: "1v1",
      map: "Alpine",
      startDate: new Date(now.getTime() + 4 * day),
      prizePool: 2000,
      entryFee: 150,
      totalSlots: 8,
      filledSlots: 2,
      status: "upcoming",
      roomId: "DUEL8",
      roomPassword: "DUELPASS",
      createdBy: admin.id,
    },
  });

  const t5 = await prisma.tournament.create({
    data: {
      name: "Bermuda BR Classic",
      description: "Past tournament — completed.",
      type: "BR",
      map: "Bermuda",
      startDate: new Date(now.getTime() - 5 * day),
      prizePool: 8000,
      entryFee: 400,
      totalSlots: 50,
      filledSlots: 50,
      status: "completed",
      createdBy: admin.id,
    },
  });

  const t6 = await prisma.tournament.create({
    data: {
      name: "Purgatory CS Showdown",
      description: "Past CS tournament — completed.",
      type: "CS",
      map: "Purgatory",
      startDate: new Date(now.getTime() - 3 * day),
      prizePool: 4000,
      entryFee: 250,
      totalSlots: 30,
      filledSlots: 30,
      status: "completed",
      createdBy: admin.id,
    },
  });

  // Registrations
  await prisma.registration.createMany({
    data: [
      { userId: player1.id, tournamentId: t1.id },
      { userId: player3.id, tournamentId: t1.id },
      { userId: player1.id, tournamentId: t5.id, result: "won", prizeWon: 5000, position: 1, kills: 12 },
      { userId: player3.id, tournamentId: t5.id, result: "eliminated", prizeWon: 0, position: 18, kills: 4 },
      { userId: player1.id, tournamentId: t6.id, result: "completed", prizeWon: 2000, position: 3, kills: 8 },
      { userId: player2.id, tournamentId: t2.id },
    ],
  });

  // ===== Transactions =====
  await prisma.transaction.createMany({
    data: [
      { userId: player1.id, type: "deposit", method: "bKash", amount: 1000, txId: "BKASH12345", status: "approved", approvedBy: admin.id, approvedAt: new Date(now.getTime() - 1 * day), createdAt: new Date(now.getTime() - 1 * day) },
      { userId: player1.id, type: "withdraw", method: "Nagad", amount: 500, withdrawNumber: "01712345678", status: "approved", approvedBy: admin.id, approvedAt: new Date(now.getTime() - 2 * day), createdAt: new Date(now.getTime() - 2 * day) },
      { userId: player1.id, type: "deposit", method: "bKash", amount: 2000, txId: "BKASH67890", status: "approved", approvedBy: admin.id, approvedAt: new Date(now.getTime() - 5 * day), createdAt: new Date(now.getTime() - 5 * day) },
      { userId: player2.id, type: "deposit", method: "Nagad", amount: 1500, txId: "NAGAD11111", status: "approved", approvedBy: admin.id, approvedAt: new Date(now.getTime() - 3 * day), createdAt: new Date(now.getTime() - 3 * day) },
      { userId: player3.id, type: "deposit", method: "bKash", amount: 1000, txId: "BKASHPEND1", status: "pending", createdAt: new Date(now.getTime() - 2 * 60 * 60 * 1000) },
      { userId: extraUsers[0].id, type: "deposit", method: "Nagad", amount: 2000, txId: "NAGADPEND1", status: "pending", createdAt: new Date(now.getTime() - 4 * 60 * 60 * 1000) },
      { userId: extraUsers[1].id, type: "withdraw", method: "bKash", amount: 500, withdrawNumber: "01812345678", status: "pending", createdAt: new Date(now.getTime() - 1 * 60 * 60 * 1000) },
      { userId: extraUsers[2].id, type: "withdraw", method: "Nagad", amount: 1200, withdrawNumber: "01987654321", status: "pending", createdAt: new Date(now.getTime() - 3 * 60 * 60 * 1000) },
    ],
  });

  // ===== Redeem Codes =====
  await prisma.redeemCode.createMany({
    data: [
      { code: "WELCOME100", reward: 100, usageLimit: 0, usedCount: 0, expiry: new Date("2026-12-31"), active: true, vipOnly: false },
      { code: "DEPOSIT500", reward: 500, usageLimit: 50, usedCount: 23, expiry: new Date("2026-06-30"), active: true, vipOnly: false },
      { code: "MAXBONUS1000", reward: 1000, usageLimit: 10, usedCount: 3, expiry: new Date("2026-06-30"), active: true, vipOnly: true },
      { code: "SUMMER250", reward: 250, usageLimit: 100, usedCount: 12, expiry: new Date("2026-09-30"), active: true, vipOnly: false },
      { code: "EXPIRED50", reward: 50, usageLimit: 50, usedCount: 50, expiry: new Date("2025-01-01"), active: false, vipOnly: false },
    ],
  });

  // ===== Promo Codes =====
  await prisma.promoCode.createMany({
    data: [
      { code: "DEPOSIT50", discountType: "fixed", amount: 50, validFrom: new Date("2026-06-20"), validTo: new Date("2026-06-30"), usageLimit: 100, usedCount: 5, active: true },
      { code: "NEWUSER100", discountType: "fixed", amount: 100, validFrom: new Date("2026-06-15"), validTo: new Date("2026-07-15"), usageLimit: 0, usedCount: 12, active: true },
      { code: "MEGA20", discountType: "percentage", amount: 20, validFrom: new Date("2026-06-01"), validTo: new Date("2026-12-31"), usageLimit: 0, usedCount: 0, active: true },
    ],
  });

  // ===== Mail =====
  await prisma.mail.createMany({
    data: [
      { senderId: admin.id, recipientId: player1.id, title: "Welcome to Tope Tour Max!", body: "You now have access to exclusive features including all 3 premium themes (Spider-Man, Lamborghini, Cosmic Garou), VIP redeem codes, and the Mail system. Enjoy your Max subscription!", createdAt: new Date(now.getTime() - 1 * day) },
      { senderId: admin.id, recipientId: player1.id, title: "New Spider-Man Theme Available!", body: "Exclusive premium Spider-Man theme now available for Max subscribers. Visit Profile > Themes to apply.", createdAt: new Date(now.getTime() - 2 * day) },
      { senderId: admin.id, recipientId: player3.id, title: "Pro Subscription Activated", body: "Your Tope Pro subscription is now active. Enjoy 2 premium themes (Spider-Man, Lamborghini) and VIP codes!", createdAt: new Date(now.getTime() - 3 * day) },
    ],
  });

  // ===== Banners =====
  await prisma.banner.createMany({
    data: [
      { title: "New Tournament Live!", imageUrl: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&q=80", scheduleFrom: new Date("2026-06-20"), scheduleTo: new Date("2026-06-30"), active: true, order: 1 },
      { title: "Upgrade to Pro Today!", imageUrl: "https://images.unsplash.com/photo-1552820728-8b83bb6b773f?w=1200&q=80", active: true, order: 2 },
      { title: "Bermuda BR — ৳10,000 Prize", imageUrl: "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=1200&q=80", active: true, order: 3 },
    ],
  });

  // ===== Settings =====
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
      { id: "announcement", value: "Spider-Man theme now available! | Limited time offer!" },
      { id: "announcementActive", value: "true" },
    ],
  });

  // ===== Subscriptions =====
  await prisma.subscription.createMany({
    data: [
      { userId: player1.id, plan: "max", expiryDate: new Date("2026-08-30"), amount: 499, paymentMethod: "bKash", transactionId: "MAXSUB1" },
      { userId: player3.id, plan: "pro", expiryDate: new Date("2026-09-15"), amount: 199, paymentMethod: "Nagad", transactionId: "PROSUB1" },
    ],
  });

  // ===== Admin Logs =====
  await prisma.adminLog.createMany({
    data: [
      { adminId: admin.id, adminName: "Tope Admin", action: "Approved deposit ৳1,000", targetType: "transaction", targetId: player1.id, createdAt: new Date(now.getTime() - 1 * day) },
      { adminId: admin.id, adminName: "Tope Admin", action: "Created tournament 'Bermuda Battle Royale'", targetType: "tournament", targetId: t1.id, createdAt: new Date(now.getTime() - 2 * day) },
      { adminId: admin.id, adminName: "Tope Admin", action: "Sent mail to @johndoe", targetType: "user", targetId: player1.id, createdAt: new Date(now.getTime() - 1 * day) },
    ],
  });

  console.log("✅ Seed complete!");
  console.log("Demo accounts:");
  console.log("  Admin:    mdazizsim4@gmail.com / siam@123");
  console.log("  Player1:  player@demo.com / demo123  (Max subscriber)");
  console.log("  Player2:  player2@demo.com / demo123 (Free)");
  console.log("  Player3:  pro@demo.com / demo123     (Pro subscriber)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
