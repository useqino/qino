const KB = 1024;
const MB = 1024 * KB;

/** A byte count as `1.5MB`, or as whole `KB` below a megabyte. */
export function formatSize(bytes: number) {
  return bytes >= MB
    ? `${Number((bytes / MB).toFixed(1))}MB`
    : `${Math.ceil(bytes / KB)}KB`;
}
