const LINE = 0.66;
const FADE = 130;
const EASE = 0.16;

export function followScroll(root: HTMLElement, still: boolean) {
  const rows = [...root.querySelectorAll("li")];
  let current = 0;
  let target = 0;
  let frame = 0;

  const draw = () => {
    const reached = current * root.offsetHeight;
    let latest: HTMLElement | undefined;
    root.style.setProperty("--y", String(current));
    for (const row of rows) {
      const middle = row.offsetTop + row.offsetHeight / 2;
      const lit = Math.max(0, Math.min(1, (reached - (middle - FADE)) / FADE));
      const on = reached >= middle - 2;
      row.style.setProperty("--k", String(still ? 1 : lit));
      row.toggleAttribute("data-on", on);
      if (on) latest = row;
    }
    for (const row of rows) row.toggleAttribute("data-now", row === latest);
  };
  const measure = () => {
    const box = root.getBoundingClientRect();
    target = still ? 1 : Math.max(0, Math.min(1, (window.innerHeight * LINE - box.top) / box.height));
  };
  const step = () => {
    current += (target - current) * EASE;
    if (Math.abs(target - current) < 0.0005) current = target;
    draw();
    frame = current === target ? 0 : requestAnimationFrame(step);
  };
  const aim = () => {
    measure();
    frame ||= requestAnimationFrame(step);
  };
  const listen = (on: boolean) => {
    const change = on ? window.addEventListener : window.removeEventListener;
    change("scroll", aim, { passive: true } as AddEventListenerOptions);
    change("resize", aim);
  };

  measure();
  current = target;
  draw();
  if (still) return;
  const observer = new IntersectionObserver(([entry]) => {
    listen(entry.isIntersecting);
    aim();
  }, { rootMargin: "50% 0px" });
  observer.observe(root);
  return () => {
    observer.disconnect();
    listen(false);
    cancelAnimationFrame(frame);
  };
}
