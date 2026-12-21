type JsonObject = Record<string, unknown>;

/** JSON with sorted keys, and characters a file name can't hold replaced. */
export function toFilenameSafeString(json: unknown) {
  const sortKeys = (_: string, value: unknown) =>
    value && typeof value == "object" && !Array.isArray(value)
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((key) => [key, (value as JsonObject)[key]]),
        )
      : value;
  return JSON.stringify(json ?? "", sortKeys)
    .replace(/[/\\?%*:|"<>]/g, "-")
    .replace(/\s+/g, "_");
}
