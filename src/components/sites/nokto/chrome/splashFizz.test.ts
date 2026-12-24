import { afterEach, expect, it, vi } from "vitest";
import { startSplashFizz } from "./splashFizz";

function setup(initialState: AudioContextState = "running", reducedMotion = false) {
  const gestures = new EventTarget();
  let state = "play";
  let elapsed = 1.2;
  const context = {
    state: initialState,
    resume: vi.fn(async () => { context.state = "running"; }),
    close: vi.fn(async () => { context.state = "closed"; }),
  };
  const createContext = vi.fn(() => context);
  const fade = vi.fn();
  const play = vi.fn(() => fade);
  const removeListener = vi.spyOn(gestures, "removeEventListener");
  const start = () => startSplashFizz({
    gestures,
    reducedMotion,
    state: () => state,
    elapsed: () => elapsed,
    createContext,
    play,
  });
  return {
    context, createContext, play, fade, start, removeListener,
    exit: () => { state = "exit"; },
    setElapsed: (value: number) => { elapsed = value; },
    gesture: (type = "pointerdown") => gestures.dispatchEvent(new Event(type)),
  };
}

it("plays immediately from the current position when audio is allowed", () => {
  const splash = setup();
  const sound = splash.start();

  expect(splash.play).toHaveBeenCalledExactlyOnceWith(splash.context, 1.2);

  sound.stop();
});

it("waits for a gesture when blocked and uses the later animation position", async () => {
  const splash = setup("suspended");
  const sound = splash.start();

  expect(splash.context.resume).not.toHaveBeenCalled();
  expect(splash.play).not.toHaveBeenCalled();
  splash.setElapsed(2);
  splash.gesture("touchend");
  await Promise.resolve();

  expect(splash.play).toHaveBeenCalledExactlyOnceWith(splash.context, 2);
  splash.gesture("keydown");
  expect(splash.context.resume).toHaveBeenCalledTimes(1);
  sound.stop();
});

afterEach(() => vi.useRealTimers());

it("drops the gesture listeners if the intro exits before a gesture", () => {
  const splash = setup("suspended");
  const sound = splash.start();

  splash.exit();
  sound.update();
  splash.gesture();

  expect(splash.context.resume).not.toHaveBeenCalled();
  expect(splash.play).not.toHaveBeenCalled();
  expect(splash.removeListener.mock.calls.map(([type]) => type))
    .toEqual(["pointerdown", "pointerup", "touchend", "keydown"]);
  expect(splash.context.close).toHaveBeenCalledOnce();
});

it("fades on exit and closes after the fade", async () => {
  vi.useFakeTimers();
  const splash = setup();
  const sound = splash.start();

  splash.exit();
  sound.update();

  expect(splash.fade).toHaveBeenCalledExactlyOnceWith(0.65);
  expect(splash.context.close).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(650);
  expect(splash.context.close).toHaveBeenCalledOnce();
});

it("skips audio when reduced motion is enabled", () => {
  const splash = setup("running", true);
  splash.start();

  expect(splash.createContext).not.toHaveBeenCalled();
});

it("stays silent when creating the audio context throws", () => {
  const splash = setup();
  splash.createContext.mockImplementation(() => { throw new Error("unavailable"); });

  expect(splash.start).not.toThrow();
  expect(splash.play).not.toHaveBeenCalled();
});

it("stays silent and closes the context when resume rejects", async () => {
  const splash = setup("suspended");
  splash.context.resume.mockRejectedValue(new Error("blocked"));
  splash.start();

  splash.gesture();
  await Promise.resolve();

  expect(splash.play).not.toHaveBeenCalled();
  expect(splash.context.close).toHaveBeenCalledOnce();
});

it("closes immediately when stopped during the fade", async () => {
  vi.useFakeTimers();
  const splash = setup();
  const sound = splash.start();

  splash.exit();
  sound.update();
  sound.stop();

  expect(splash.context.close).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(650);
  expect(splash.context.close).toHaveBeenCalledOnce();
});

it("never starts if a pending resume finishes after exit", async () => {
  const splash = setup("suspended");
  const resume = Promise.withResolvers<void>();
  splash.context.resume.mockReturnValue(resume.promise);
  const sound = splash.start();

  splash.gesture();
  splash.exit();
  sound.update();
  resume.resolve();
  await resume.promise;

  expect(splash.play).not.toHaveBeenCalled();
  expect(splash.context.close).toHaveBeenCalledOnce();
});
