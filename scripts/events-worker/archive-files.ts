import { randomUUID } from "node:crypto";
import { copyFile, mkdir, readdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { archiveMonthDir } from "../../src/lib/events/archive-store.ts";

export async function writeAtomic(path: string, contents: string | Uint8Array, signal: AbortSignal) {
  await mkdir(dirname(path), { recursive: true });
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, contents, { signal });
    signal.throwIfAborted();
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}

export async function backupArchive(root: string, today: string, slugs: Iterable<string>) {
  const backups = join(root, "archive-backups");
  await mkdir(backups, { recursive: true });
  const days = (await readdir(backups, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && /^\d{4}-\d{2}-\d{2}$/.test(entry.name))
    .map((entry) => entry.name);
  if (!days.includes(today)) {
    const temporary = join(backups, `.${today}-${randomUUID()}`);
    await mkdir(temporary);
    try {
      for (const slug of slugs) {
        const destination = archiveMonthDir(temporary, slug);
        await mkdir(destination, { recursive: true });
        await copyFile(join(archiveMonthDir(root, slug), "events.json"), join(destination, "events.json"));
      }
      await rename(temporary, join(backups, today));
    } finally {
      await rm(temporary, { recursive: true, force: true });
    }
    days.push(today);
  }

  for (const day of days.sort().reverse().slice(14)) {
    await rm(join(backups, day), { recursive: true });
  }
}
