/** A real shop sender. The Resend sandbox address can only mail the account owner. */
export function configuredSender(from: string | undefined) {
  const value = from?.trim();
  if (!value) return undefined;
  const match = value.match(/<([^>]+)>/);
  const email = (match?.[1] ?? value).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return undefined;
  if (email.endsWith("@resend.dev")) return undefined;
  return value;
}

export function replyAddress(value: string | undefined) {
  const sender = configuredSender(value);
  if (!sender) return undefined;
  const match = sender.match(/<([^>]+)>/);
  return (match?.[1] ?? sender).trim();
}

export function resendErrorMessage(status: number, body: string) {
  let message = "";
  try {
    const parsed = JSON.parse(body) as { message?: unknown };
    if (typeof parsed.message === "string") message = parsed.message.replace(/\s+/g, " ").trim();
  } catch {
    message = "";
  }
  const text = message || `The email service returned ${status}.`;
  return text.slice(0, 180);
}
