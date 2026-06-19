// Tope Tour — Shared TypeScript types

export type Role = "player" | "moderator" | "admin" | "superadmin";
export type ProStatus = "free" | "pro" | "max";
export type Language = "en" | "bn";
export type ThemeId =
  | "default"
  | "neon"
  | "ocean"
  | "spiderman"
  | "lambo"
  | "garou";

export type TournamentType = "BR" | "CS" | "LW" | "1v1";
export type TournamentStatus = "upcoming" | "active" | "completed" | "cancelled";
export type TxType = "deposit" | "withdraw" | "manual_adjust" | "subscription" | "redeem" | "referral_commission";
export type TxStatus = "pending" | "approved" | "rejected";
export type PaymentMethod = "bKash" | "Nagad";

export interface SafeUser {
  id: string;
  ttid: string;
  name: string;
  username: string;
  email: string;
  phone: string | null;
  balance: number;
  proStatus: ProStatus;
  proExpiry: string | null;
  language: Language;
  theme: ThemeId;
  darkMode: boolean;
  avatarUrl: string | null;
  joinedDate: string;
  banned: boolean;
  banReason: string | null;
  role: Role;
  totalMatches: number;
  totalScore: number;
  referralCode: string;
  referredByCode: string | null;
}

export interface Tournament {
  id: string;
  name: string;
  description: string | null;
  type: TournamentType;
  map: string;
  startDate: string;
  prizePool: number;
  entryFee: number;
  totalSlots: number;
  filledSlots: number;
  status: TournamentStatus;
  roomId: string | null;
  roomPassword: string | null;
  roomRevealed: boolean;
  bannerUrl: string | null;
  createdBy: string;
  createdAt: string;
  registered?: boolean;
}

export interface Transaction {
  id: string;
  userId: string;
  type: TxType;
  method: string | null;
  amount: number;
  txId: string | null;
  withdrawNumber: string | null;
  status: TxStatus;
  reason: string | null;
  promoCode: string | null;
  promoBonus: number;
  approvedBy: string | null;
  approvedAt: string | null;
  createdAt: string;
  user?: { name: string; username: string; ttid: string };
}

export interface RedeemCode {
  id: string;
  code: string;
  reward: number;
  usageLimit: number;
  usedCount: number;
  expiry: string | null;
  active: boolean;
  vipOnly: boolean;
  createdAt: string;
}

export interface PromoCode {
  id: string;
  code: string;
  discountType: "fixed" | "percentage";
  amount: number;
  validFrom: string;
  validTo: string;
  usageLimit: number;
  usedCount: number;
  active: boolean;
}

export interface Mail {
  id: string;
  senderId: string | null;
  recipientId: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  sender?: { name: string; username: string };
}

export interface Banner {
  id: string;
  title: string | null;
  imageUrl: string;
  linkUrl: string | null;
  scheduleFrom: string | null;
  scheduleTo: string | null;
  active: boolean;
  order: number;
}

export interface Subscription {
  id: string;
  userId: string;
  plan: "pro" | "max";
  purchaseDate: string;
  expiryDate: string;
  active: boolean;
  amount: number;
}

export interface LeaderboardEntry {
  rank: number;
  id: string;
  name: string;
  username: string;
  score: number;
  proStatus: ProStatus;
  avatarUrl: string | null;
}

export interface AdminLog {
  id: string;
  adminId: string;
  adminName: string;
  action: string;
  targetType: string | null;
  targetId: string | null;
  details: string | null;
  createdAt: string;
}

export interface Settings {
  bkashNumber: string;
  nagadNumber: string;
  telegramUrl: string;
  facebookUrl: string;
  minDeposit: number;
  minWithdraw: number;
  proPrice: number;
  maxPrice: number;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  announcement: string;
  announcementActive: boolean;
}

export interface AppStats {
  totalUsers: number;
  activeTournaments: number;
  pendingDeposits: number;
  pendingWithdrawals: number;
  totalRevenue: number;
}

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  nameBn: string;
  type: "default" | "free" | "paid";
  requires?: ProStatus;
  darkModeOnly: boolean;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
  };
  description: string;
}
