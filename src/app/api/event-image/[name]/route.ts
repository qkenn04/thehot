import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getEventsDataDir } from "@/lib/events/config";
import { eventImagePattern } from "@/lib/events/schema";

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const dataDir = getEventsDataDir();
  if (!dataDir || !eventImagePattern.test(name)) return new Response(null, { status: 404 });

  try {
    const image = await readFile(join(dataDir, "images", name));
    return new Response(new Uint8Array(image), {
      headers: {
        "Content-Type": "image/jpeg",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
