import { ENV } from "./_core/env";

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Emails the owner when someone signs up. Best effort: does nothing until
 * RESEND_API_KEY and SIGNUP_ALERT_FROM are set, and never throws, so an email
 * problem can never block a sign-up.
 */
export async function notifyOwnerOfSignup(user: { name: string | null; email: string }): Promise<void> {
  if (!ENV.resendApiKey || !ENV.signupAlertFrom || !ENV.ownerEmail) return;
  try {
    const name = user.name?.trim() || "No name given";
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${ENV.resendApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: ENV.signupAlertFrom,
        to: [ENV.ownerEmail],
        subject: "New sign-up on The Right-People List",
        html: `<p>Someone new signed up for The Right-People List.</p><p><strong>Name:</strong> ${escapeHtml(name)}<br><strong>Email:</strong> ${escapeHtml(user.email)}</p>`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.warn("[SignupAlert] Email service answered", res.status);
  } catch (error) {
    console.warn("[SignupAlert] Failed to send:", error);
  }
}
