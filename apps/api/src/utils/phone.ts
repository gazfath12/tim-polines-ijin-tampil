/** Normalises Indonesian phone numbers to the `+62...` form. */
export function normalizePhone(input: string): string {
  const digits = input.replace(/[^\d+]/g, "");

  if (digits.startsWith("+62")) {
    return `+62${digits.slice(3)}`;
  }
  if (digits.startsWith("62")) {
    return `+62${digits.slice(2)}`;
  }
  if (digits.startsWith("0")) {
    return `+62${digits.slice(1)}`;
  }
  return digits.startsWith("+") ? digits : `+62${digits}`;
}
