"use client";

import { usePathname } from "next/navigation";
import { createContext, Fragment, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import styles from "./PageTransition.module.css";

const PageTransitionContext = createContext({ restart: () => {}, tick: 0 });

/** Replays the current page's entrance (used when the logo is clicked on the home page). */
export function useRestartPage() {
  return useContext(PageTransitionContext).restart;
}

/** Increments each time the page entrance is replayed; use it as a React key to remount animations. */
export function usePageTick() {
  return useContext(PageTransitionContext).tick;
}

export function PageTransition({ children, header }: { children: ReactNode; header: ReactNode }) {
  const pathname = usePathname();
  const [tick, setTick] = useState(0);
  const [navigation, setNavigation] = useState({ pathname, hasNavigated: false });

  if (navigation.pathname !== pathname) {
    setNavigation({ pathname, hasNavigated: true });
  }

  const restart = useCallback(() => setTick((value) => value + 1), []);
  const value = useMemo(() => ({ restart, tick }), [restart, tick]);

  return (
    <PageTransitionContext.Provider value={value}>
      <div className={navigation.hasNavigated ? styles.enter : "w-full"}>
        {header}
        <Fragment key={pathname}>{children}</Fragment>
      </div>
    </PageTransitionContext.Provider>
  );
}
