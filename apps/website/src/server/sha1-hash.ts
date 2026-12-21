/** A string's SHA-1, in hex: only a short, stable file name, not security. */
export async function sha1Hash(message: string) {
  const hash = await crypto.subtle.digest(
    "SHA-1",
    new TextEncoder().encode(message),
  );
  return Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}
