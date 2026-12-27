/** Only concrete public post URLs may be presented as evidence. */
export function isConcreteSourceUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    if (!url.hostname || url.hostname.includes("example.")) return false;
    if (url.pathname === "/" || url.pathname.length < 2) return false;
    return true;
  } catch {
    return false;
  }
}
