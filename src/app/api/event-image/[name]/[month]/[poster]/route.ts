import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getEventsDataDir } from "@/lib/events/config";
import { archiveMonthPattern, archiveYearPattern, archiveImagePattern } from "@/lib/events/schema";

type ImageParams = { name: string; month: string; poster: string };

export async function GET(_request: Request, { params }: { params: Promise<ImageParams> }) {
  const { name: year, month, poster: name } = await params;
  const root = getEventsDataDir();
  if (!root || !archiveYearPattern.test(year) || !archiveMonthPattern.test(month) || !archiveImagePattern.test(name)) {
    return new Response(null, { status: 404 });
  }
  try {
    const image = await readFile(join(root, "archive", year, month, "images", name));
    if (image.length < 4 || image[0] !== 0xff || image[1] !== 0xd8) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(image), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
