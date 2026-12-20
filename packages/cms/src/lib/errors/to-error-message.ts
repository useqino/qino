/** An error's message, or the thrown value as a string. */
export function toErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
