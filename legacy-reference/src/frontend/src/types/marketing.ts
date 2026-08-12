// Local marketing types — mirrors backend MarketingActor, BlogAdminActor, DarajaActor, BufferActor, AiProviderStatusActor.
// These are defined locally because the backend.d.ts may not yet export them.

export type SocialPlatform = "twitter" | "facebook" | "linkedin";
export type SocialPostStatus = "draft" | "scheduled" | "published";

export interface SocialPost {
  id: number;
  topic: string;
  platform: SocialPlatform;
  content: string;
  hashtags: string[];
  status: SocialPostStatus;
  scheduledDate?: number;
  createdAt: number;
  updatedAt: number;
  bufferResult?: string;
}

export interface CalendarEntry {
  id: number;
  postId: number;
  scheduledDate: number;
  platform: string;
  status: string;
}

export interface BilingualText {
  en: string;
  sw: string;
}

export interface MarketingArticle {
  id: number;
  slug: string;
  title: BilingualText;
  summary: BilingualText;
  body: BilingualText;
  category: string;
  faqItems: any[];
  relatedSlugs: string[];
  isPublished: boolean;
  createdAt: number;
  updatedAt: number;
}

/** Article fields accepted by createArticle/updateArticle (server-managed fields stripped). */
export type MarketingArticleInput = Omit<
  MarketingArticle,
  "id" | "createdAt" | "updatedAt"
>;

export type DarajaEnvironment = "sandbox" | "production";

export interface DarajaCredentials {
  consumerKey: string;
  consumerSecret: string;
  shortcode: string;
  passkey: string;
  environment: DarajaEnvironment;
}

export interface DarajaCredentialsInput {
  consumerKey: string;
  consumerSecret: string;
  shortcode: string;
  passkey: string;
  environment: DarajaEnvironment;
}

export interface DarajaCredentialsView {
  consumerKey: string;
  consumerSecret: string;
  shortcode: string;
  passkey: string;
  environment: DarajaEnvironment;
  revealConsumerSecret: boolean;
  revealPasskey: boolean;
}

export interface DarajaTransaction {
  id: string;
  phone: string;
  amount: bigint;
  checkoutRequestId: string;
  resultCode: bigint;
  resultDesc: string;
  timestamp: bigint;
  mpesaCheckoutRequestId: string | null;
}

export interface StkPushInput {
  phone: string;
  amount: bigint;
  description: string;
}

export interface StkPushResult {
  checkoutRequestId: string;
  success: boolean;
  errorMessage: string | null;
}

export interface BufferCredentials {
  accessToken: string;
}

export interface BufferCredentialsView {
  accessTokenMasked: string;
  isConfigured: boolean;
}

export interface BufferPushResult {
  id: number;
  postId: number;
  success: boolean;
  errorMessage?: string;
  scheduledAt?: number;
  timestamp: number;
}

export interface AiProviderStatus {
  isMock: boolean;
  isAiConfigured: boolean;
  maskedKey: string;
  provider: string;
  model: string;
}

// ---- Actor interfaces (method signatures matching backend) ----

export interface MarketingActor {
  generateSocialPost: (input: {
    topic: string;
    platform: SocialPlatform;
  }) => Promise<SocialPost>;
  savePost: (post: SocialPost) => Promise<SocialPost>;
  listPosts: () => Promise<SocialPost[]>;
  getPost: (id: number) => Promise<SocialPost | null>;
  updatePost: (post: SocialPost) => Promise<SocialPost>;
  deletePost: (id: number) => Promise<boolean>;
  listCalendarEntries: () => Promise<CalendarEntry[]>;
  saveCalendarEntry: (entry: CalendarEntry) => Promise<CalendarEntry>;
  updateCalendarEntry: (entry: CalendarEntry) => Promise<CalendarEntry>;
  deleteCalendarEntry: (id: number) => Promise<boolean>;
  pushToBuffer: (postId: number) => Promise<BufferPushResult>;
}

export interface BlogAdminActor {
  createArticle: (input: MarketingArticleInput) => Promise<MarketingArticle>;
  updateArticle: (
    id: number,
    input: MarketingArticleInput,
  ) => Promise<MarketingArticle>;
  deleteArticle: (id: number) => Promise<boolean>;
  publishArticle: (id: number) => Promise<MarketingArticle>;
  unpublishArticle: (id: number) => Promise<MarketingArticle>;
  listAdminArticles: () => Promise<MarketingArticle[]>;
  getAdminArticle: (id: number) => Promise<MarketingArticle | null>;
  listPublishedArticles: () => Promise<MarketingArticle[]>;
  getPublishedArticleBySlug: (slug: string) => Promise<MarketingArticle | null>;
}

export interface DarajaActor {
  getDarajaCredentials: (
    revealConsumerSecret: boolean,
    revealPasskey: boolean,
  ) => Promise<DarajaCredentialsView>;
  setDarajaCredentials: (
    input: DarajaCredentialsInput,
  ) => Promise<{ ok: null } | { err: string }>;
  clearDarajaCredentials: () => Promise<{ ok: null } | { err: string }>;
  initiateStkPush: (
    input: StkPushInput,
  ) => Promise<{ ok: StkPushResult } | { err: string }>;
  darajaCallback: (payload: string) => Promise<{ ok: null } | { err: string }>;
  listDarajaTransactions: () => Promise<DarajaTransaction[]>;
  testDarajaConnection: () => Promise<{ ok: null } | { err: string }>;
  // ---- M-Pesa Daraja 2.0 endpoints (see types/new-features.ts) ----
  createStandingOrder: (
    input: import("./new-features").StandingOrderInput,
  ) => Promise<import("./new-features").StandingOrderResult>;
  cancelStandingOrder: (
    phone: string,
  ) => Promise<import("./new-features").StandingOrderResult>;
  pauseStandingOrder: (
    phone: string,
  ) => Promise<import("./new-features").StandingOrderResult>;
  queryStandingOrderStatus: (
    phone: string,
  ) => Promise<import("./new-features").StandingOrderResult>;
  listStandingOrders: () => Promise<import("./new-features").StandingOrder[]>;
  listMyReceipts: (
    phone: string,
  ) => Promise<import("./new-features").ReceiptNotification[]>;
  listMyPaymentHistory: (phone: string) => Promise<DarajaTransaction[]>;
  markMyReceiptRead: (
    receiptId: bigint,
    phone: string,
  ) => Promise<import("./new-features").ReceiptNotification | null>;
  darajaValidationWebhook: (
    origin: string,
    payload: string,
  ) => Promise<import("./new-features").DarajaWebhookResponse>;
  darajaConfirmationWebhook: (
    origin: string,
    payload: string,
  ) => Promise<import("./new-features").DarajaWebhookResponse>;
  darajaRatibaCallback: (
    origin: string,
    payload: string,
  ) => Promise<import("./new-features").DarajaWebhookResponse>;
}

export interface BufferActor {
  getBufferCredentialsView: () => Promise<BufferCredentialsView>;
  setBufferCredentials: (
    creds: BufferCredentials,
  ) => Promise<BufferCredentialsView>;
  clearBufferCredentials: () => Promise<boolean>;
}

export interface AiProviderStatusActor {
  getAiProviderStatus: () => Promise<AiProviderStatus>;
}
