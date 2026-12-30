export const ENV = {
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  ownerEmail: (process.env.OWNER_EMAIL ?? "").toLowerCase(),
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  signupAlertFrom: process.env.SIGNUP_ALERT_FROM ?? "",
  isProduction: process.env.NODE_ENV === "production",
};
