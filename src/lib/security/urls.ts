/** An https link with no login embedded in the address. */
export function safeHttpsUrl(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password) return "";
    return url.toString();
  } catch {
    return "";
  }
}

/** Snapchat usernames only. Drops anything that could change the path. */
export function safeSnapchatHandle(value: string) {
  const handle = value.trim();
  if (!/^[A-Za-z0-9._-]{1,40}$/.test(handle)) return "";
  return handle;
}
