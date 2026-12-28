import { beerLevel, buttonCenter } from "./beerLevel";

const HEADROOM = 104;
const SMALL_SCREEN = "(max-width: 760px)";
const FOAM_ROWS = [[11, 13, 21, 2], [13, 11, 19, 11], [17, 8, 16, 20]] as const;
const FOAM_COLORS = ["#fbe3ae", "#fff0cf", "#fffaf0"];

type Foam = { row: number; x: number; y: number; radius: number; phase: number };
type Bubble = { x: number; y: number; radius: number; speed: number; phase: number };
type Ring = { x: number; y: number; radius: number; phase: number };

function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = Math.imul(state ^ (state >>> 15), state | 1);
    state ^= state + Math.imul(state ^ (state >>> 7), state | 61);
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296;
  };
}

function foamAlong(width: number, random: () => number): Foam[] {
  const foam: Foam[] = [];
  FOAM_ROWS.forEach(([step, smallest, largest, lift], row) => {
    for (let x = largest; x <= width - largest; x += step * (0.75 + random() * 0.5)) {
      foam.push({ row, x, radius: smallest + random() * (largest - smallest), y: -lift - random() * 7, phase: random() * 6.3 });
    }
  });
  return foam;
}

function ringAround(width: number, height: number, random: () => number): Ring[] {
  const ring: Ring[] = [];
  const cap = height / 2;
  const straight = width - height;
  for (let distance = 0; distance < 2 * straight + Math.PI * height; distance += 10 + random() * 7) {
    let rest = distance;
    let x: number;
    let y: number;
    if (rest < straight) {
      x = cap + rest;
      y = 0;
    } else if ((rest -= straight) < Math.PI * cap) {
      x = width - cap + Math.sin(rest / cap) * cap;
      y = cap - Math.cos(rest / cap) * cap;
    } else if ((rest -= Math.PI * cap) < straight) {
      x = width - cap - rest;
      y = height;
    } else {
      rest -= straight;
      x = cap - Math.sin(rest / cap) * cap;
      y = cap + Math.cos(rest / cap) * cap;
    }
    ring.push({ x: x - width / 2, y: y - cap, radius: 6 + random() * 8, phase: random() * 6.3 });
  }
  return ring;
}

function circle(context: CanvasRenderingContext2D, x: number, y: number, radius: number, from = 0, to = 7) {
  context.beginPath();
  context.arc(x, y, Math.max(0, radius), from, to);
}

export function pourBeer(glass: HTMLElement, canvas: HTMLCanvasElement, button: HTMLElement) {
  const context = canvas.getContext("2d");
  if (!context?.roundRect) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const narrow = window.matchMedia(SMALL_SCREEN);
  const touch = window.matchMedia("(hover: none)").matches;
  let width = 0;
  let height = 0;
  let foam: Foam[] = [];
  let bubbles: Bubble[] = [];
  let ring: Ring[] = [];
  let level = still ? 1 : 0;
  let heat = 0;
  let hovered = 0;
  let swell = 0;
  let spilling = false;
  let pointed = false;
  let spilled = false;
  let spillUntil = 0;
  let last = 0;
  let near = false;
  let frame = 0;

  const resize = () => {
    const random = seededRandom(9);
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    ({ width, height } = glass.getBoundingClientRect());
    canvas.width = width * ratio;
    canvas.height = (height + HEADROOM) * ratio;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height + HEADROOM}px`;
    context.setTransform(ratio, 0, 0, ratio, 0, HEADROOM * ratio);
    foam = foamAlong(width, random);
    ring = ringAround(button.offsetWidth, button.offsetHeight, random);
    bubbles = Array.from({ length: Math.ceil(Math.min(120, width / 11)) }, () => ({
      x: random() * width, y: random(), radius: 1 + random() * random() * 5.5, speed: 0.05 + random() * 0.12, phase: random() * 6.3,
    }));
  };

  const wave = (x: number, time: number) =>
    Math.sin(x * 0.011 + time * 1.5) * (2.2 + heat * 5) + Math.sin(x * 0.027 - time * 2.1) * (1.2 + heat * 3);

  const outline = (inset = 0) => {
    const base = Math.min(44, width * 0.075) - inset;
    context.beginPath();
    context.roundRect(inset, inset, width - 2 * inset, height - 2 * inset, [12, 12, base, base]);
  };

  const drawGlass = () => {
    context.save();
    outline();
    context.clip();
    context.fillStyle = "#1b1714";
    context.fillRect(0, 0, width, height);
    const shine = context.createLinearGradient(0, 0, width * 0.5, 0);
    shine.addColorStop(0, "rgba(255,235,200,.10)");
    shine.addColorStop(1, "rgba(255,235,200,0)");
    context.fillStyle = shine;
    context.fillRect(0, 0, width, height);
    context.restore();
  };

  const drawBeer = (top: number, time: number) => {
    context.save();
    outline();
    context.clip();
    context.beginPath();
    context.moveTo(0, height);
    for (let x = 0; x <= width + 8; x += 8) context.lineTo(Math.min(x, width), top + wave(x, time));
    context.lineTo(width, height);
    context.closePath();
    const beer = context.createLinearGradient(0, top, 0, height);
    beer.addColorStop(0, "#ffe08a");
    beer.addColorStop(0.45, "#ffc94f");
    beer.addColorStop(1, "#f5a524");
    context.fillStyle = beer;
    context.fill();
    context.clip();
    const gloss = context.createLinearGradient(0, 0, width, 0);
    for (const [stop, alpha] of [[0, 0.22], [0.05, 0], [0.32, 0], [0.45, 0.2], [0.6, 0], [1, 0]]) gloss.addColorStop(stop, `rgba(255,255,255,${alpha})`);
    context.fillStyle = gloss;
    context.fillRect(0, 0, width, height);
    context.fillStyle = "rgba(255,250,225,.42)";
    context.strokeStyle = "rgba(255,255,255,.75)";
    context.lineWidth = 1;
    for (const bubble of bubbles) {
      const y = height - ((bubble.y + time * bubble.speed * (1 + heat * 2.2)) % 1) * (height - top + 6);
      circle(context, bubble.x + Math.sin(time * 1.7 + bubble.phase) * 3, y, bubble.radius);
      context.fill();
      context.stroke();
    }
    context.restore();
  };

  const drawFoam = (top: number, time: number) => {
    const grow = Math.min(1, level * 2.2) * (0.86 + heat * 0.22 + swell * 0.42);
    const place = (puff: Foam) => {
      const radius = puff.radius * grow;
      return [
        Math.max(radius, Math.min(width - radius, puff.x + Math.sin(time * 0.5 + puff.phase) * 2)),
        top + wave(puff.x, time) + puff.y * grow + swell * (puff.row === 0 ? 7 : -7) + Math.sin(time * (1.1 + swell * 3) + puff.phase) * (1.1 + swell * 1.6) + 4,
        radius,
      ] as const;
    };
    context.save();
    context.beginPath();
    context.rect(0, -HEADROOM, width, height + HEADROOM);
    context.clip();
    context.fillStyle = "#f3cb78";
    for (const puff of foam) {
      if (puff.row !== 0) continue;
      const [x, y, radius] = place(puff);
      circle(context, x, y + 4, radius);
      context.fill();
    }
    FOAM_COLORS.forEach((color, row) => {
      context.fillStyle = color;
      for (const puff of foam) {
        if (puff.row !== row) continue;
        circle(context, ...place(puff));
        context.fill();
      }
    });
    context.strokeStyle = "rgba(214,160,70,.30)";
    context.lineWidth = 1.2;
    for (const puff of foam) {
      if (puff.row === 0) continue;
      const [x, y, radius] = place(puff);
      circle(context, x, y, radius * 0.72, 0.5, 2.2);
      context.stroke();
    }
    context.restore();
  };

  const drawRim = () => {
    const rim = context.createLinearGradient(0, height * 0.25, 0, height);
    rim.addColorStop(0, "rgba(255,255,255,0)");
    rim.addColorStop(1, "rgba(255,255,255,.5)");
    context.save();
    context.beginPath();
    context.rect(0, height * 0.25, width, height);
    context.clip();
    outline(5);
    context.strokeStyle = rim;
    context.lineWidth = 2;
    context.stroke();
    context.restore();
  };

  const floatButton = (time: number) => {
    const small = narrow.matches;
    const buttonHeight = button.offsetHeight;
    const resting = button.offsetTop + buttonHeight / 2;
    const middle = still ? resting : buttonCenter({ height, buttonHeight, level, small }) + Math.sin(time * 1.5) * (2.5 + heat * 2.5);
    const tilt = still ? 0 : (Math.sin(time * 1.1) * (small ? 0.6 : 1.3 + heat * 1.2) * Math.PI) / 180;
    button.style.transform = still ? "" : `translateY(${(middle - resting).toFixed(2)}px) rotate(${tilt.toFixed(4)}rad)`;
    if (level <= 0.05) return;
    const froth = Math.min(1, level * 1.6);
    context.save();
    context.translate(button.offsetLeft + button.offsetWidth / 2, middle);
    context.rotate(tilt);
    for (const [color, drop, scale] of [["#f3cb78", 5, 1], ["#fff3d6", 0, 1], ["#fffaf0", -3, 0.6]] as const) {
      context.fillStyle = color;
      for (const puff of ring) {
        circle(context, puff.x + Math.sin(time * 0.9 + puff.phase) * 1.5, puff.y + drop + Math.cos(time * 0.8 + puff.phase) * 1.2, puff.radius * froth * scale * (1 + heat * 0.28));
        context.fill();
      }
    }
    context.restore();
  };

  const draw = (time: number) => {
    const top = height * (1 - level);
    context.clearRect(0, -HEADROOM, width, height + HEADROOM);
    drawGlass();
    if (level > 0.004) {
      drawBeer(top, time);
      drawFoam(top, time);
    }
    drawRim();
    floatButton(time);
    glass.style.setProperty("--l", level.toFixed(3));
    glass.style.setProperty("--spill", swell.toFixed(3));
  };

  const target = () => {
    const box = glass.getBoundingClientRect();
    return beerLevel(box.top, box.height, window.innerHeight);
  };
  const flow = (time: number) => {
    const step = Math.min(0.05, time - (last || time));
    last = time;
    spilling = level > 0.9 && (pointed || time < spillUntil);
    if (touch) {
      if (level > 0.985 && !spilled) {
        spilled = true;
        spillUntil = time + 2.2;
      }
      if (level < 0.4) spilled = false;
    }
    swell += ((spilling ? 1 : 0) - swell) * Math.min(1, step * (spilling ? 3.2 : 2.4));
  };
  const tick = (now: number) => {
    const time = now / 1000;
    level += (target() - level) * 0.09;
    heat += (Math.max(hovered * 0.35, spilling ? 1 : 0) - heat) * 0.06;
    flow(time);
    draw(time);
    frame = requestAnimationFrame(tick);
  };
  const run = () => {
    const wanted = !still && near && !document.hidden;
    if (wanted && !frame) frame = requestAnimationFrame(tick);
    if (!wanted) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  const warm = () => { hovered = 1; };
  const cool = () => { hovered = 0; };
  const point = () => { pointed = true; };
  const unpoint = () => { pointed = false; };
  const focus = () => { pointed = glass.matches(":focus-visible"); };

  const sizes = new ResizeObserver(() => {
    resize();
    draw(3);
  });
  const sight = new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    if (!near && !still) {
      level = target();
      draw(3);
    }
    run();
  }, { rootMargin: "80px 0px" });

  resize();
  if (!still) level = target();
  draw(3);
  glass.toggleAttribute("data-poured", true);
  sizes.observe(glass);
  sizes.observe(button);
  sight.observe(glass);
  glass.addEventListener("pointerenter", warm);
  glass.addEventListener("pointerleave", cool);
  button.addEventListener("pointerenter", point);
  button.addEventListener("pointerleave", unpoint);
  glass.addEventListener("focus", focus);
  glass.addEventListener("blur", unpoint);
  document.addEventListener("visibilitychange", run);

  return () => {
    sizes.disconnect();
    sight.disconnect();
    cancelAnimationFrame(frame);
    glass.removeEventListener("pointerenter", warm);
    glass.removeEventListener("pointerleave", cool);
    button.removeEventListener("pointerenter", point);
    button.removeEventListener("pointerleave", unpoint);
    glass.removeEventListener("focus", focus);
    glass.removeEventListener("blur", unpoint);
    document.removeEventListener("visibilitychange", run);
    glass.removeAttribute("data-poured");
    button.style.transform = "";
  };
}
