/** Falls back to the default when a variable is missing, not a number or out of range. */
export function readNumber(
  value: string | undefined,
  fallback: number,
  min: number,
  max = Number.MAX_SAFE_INTEGER
): number {
  const parsed = value?.trim() ? Number(value) : NaN;
  return parsed >= min && parsed <= max ? parsed : fallback;
}
