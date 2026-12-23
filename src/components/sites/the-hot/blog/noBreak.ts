export function formatNoBreak(text: string): string {
  return text
    .replace(/(\d)\s+₫/g, "$1\u00A0₫")
    .replace(/\b(0\d{3})\s+(\d{3})\s+(\d{3})\b/g, "$1\u00A0$2\u00A0$3");
}
