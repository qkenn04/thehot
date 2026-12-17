export function getEventsDataDir(): string | undefined {
  return process.env.EVENTS_DATA_DIR?.trim() || undefined;
}
