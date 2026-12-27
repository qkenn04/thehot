const contactFooter = /\n[ \t]*[—–_-]{3,}[ \t]*\n\s*📍[\s\S]*$/u;

export function withoutContactFooter(caption: string | undefined): string | undefined {
  return caption?.replace(/\r\n/g, "\n").replace(contactFooter, "").trim() || undefined;
}
