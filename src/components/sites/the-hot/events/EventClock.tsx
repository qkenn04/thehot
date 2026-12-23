"use client";

import { useSyncExternalStore } from "react";

function subscribeToClock(notify: () => void) {
  const timer = window.setInterval(notify, 60_000);
  const refresh = () => {
    if (document.visibilityState === "visible") notify();
  };
  document.addEventListener("visibilitychange", refresh);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", refresh);
  };
}

const getClockSnapshot = () => Math.floor(Date.now() / 60_000);
const getServerClockSnapshot = () => null;

export function useClientNow(): number | null {
  const minute = useSyncExternalStore(subscribeToClock, getClockSnapshot, getServerClockSnapshot);
  return minute === null ? null : minute * 60_000;
}
