export function publicAuthError(message: string) {
  const lower = message.toLowerCase();
  if (
    lower.includes("pwned") ||
    lower.includes("leaked password") ||
    lower.includes("haveibeenpwned") ||
    lower.includes("compromised password") ||
    lower.includes("password is known to be") ||
    lower.includes("weak password")
  ) {
    return "That password has appeared in a public leak. Choose a different one with at least 8 characters.";
  }
  if (lower.includes("invalid login") || lower.includes("invalid credentials")) {
    return "The email or password is not right.";
  }
  if (lower.includes("email not confirmed") || lower.includes("not confirmed")) {
    return "Confirm your email from the message we sent, then sign in.";
  }
  if (lower.includes("already registered") || lower.includes("already been registered") || lower.includes("user already")) {
    return "Check your email to confirm your account, or sign in if you already have one.";
  }
  if (lower.includes("rate limit") || lower.includes("too many")) {
    return "Please wait a few minutes, then try again.";
  }
  return "That did not work. Please try again.";
}
