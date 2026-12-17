import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getEventsDataDir } from "./config";
import { eventsFileSchema, type ParsedEvent } from "./schema";

export async function readEvents(): Promise<ParsedEvent[]> {
  const dataDir = getEventsDataDir();
  if (!dataDir) {
    console.warn("[events] EVENTS_DATA_DIR is missing");
    return [];
  }

  try {
    const contents: unknown = JSON.parse(await readFile(join(dataDir, "events.json"), "utf8"));
    const result = eventsFileSchema.safeParse(contents);
    if (result.success) return result.data.events;
    console.warn("[events] events.json failed schema validation");
  } catch {
    console.warn("[events] Could not read or parse events.json");
  }

  return [];
}
