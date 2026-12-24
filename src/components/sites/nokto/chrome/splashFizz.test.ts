import { afterEach, expect, it, vi } from "vitest";
import { startSplashFizz } from "./splashFizz";

function setup(initialState: AudioContextState = "running", reducedMotion = false) {
  const gestures = new EventTarget();
  const source = { buffer: null, connect: vi.fn(), start: vi.fn() };
  const gain = { connect: vi.fn(), gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() } };
  const buffer = {} as AudioBuffer;
  const download = Promise.withResolvers<Response>();
  const fetchAudio = vi.fn((_url: string, _options: RequestInit) => download.promise);
  vi.stubGlobal("fetch", fetchAudio);

  let state = "play";
  const context = Object.assign(new EventTarget(), {
    state: initialState,
    resume: vi.fn(async () => { context.state = "running"; }),
    close: vi.fn(async () => { context.state = "closed"; }),
    decodeAudioData: vi.fn(async () => buffer),
    createBufferSource: () => source,
    createGain: () => gain,
    destination: {},
    currentTime: 4,
  });
  const createContext = vi.fn(() => context as unknown as AudioContext);
  const start = () => startSplashFizz({
    gestures,
    reducedMotion,
    state: () => state,
    createContext,
  });
  return {
    context, source, gain, buffer, createContext, fetchAudio, download, start,
    finishDownload: () => download.resolve(new Response(new ArrayBuffer(1))),
    exit: () => { state = "exit"; },
    gesture: (type = "pointerdown") => gestures.dispatchEvent(new Event(type)),
  };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("starts the decoded recording from its beginning when sound is already allowed", async () => {
  const splash = setup();
  const sound = splash.start();

  expect(splash.fetchAudio).toHaveBeenCalledWith(
    "/sites/the-hot-beer-garden/audio/beer-open.v1.m4a",
    expect.objectContaining({ priority: "low" }),
  );
  expect(splash.source.start).not.toHaveBeenCalled();
  splash.finishDownload();

  await vi.waitFor(() => expect(splash.source.start).toHaveBeenCalledExactlyOnceWith(0, 0));
  expect(splash.source.buffer).toBe(splash.buffer);
  sound.stop();
});

it("waits for a gesture when decoding finishes before sound is allowed", async () => {
  const splash = setup("suspended");
  const sound = splash.start();
  splash.finishDownload();

  await vi.waitFor(() => expect(splash.context.decodeAudioData).toHaveBeenCalledOnce());
  expect(splash.source.start).not.toHaveBeenCalled();
  splash.gesture("touchend");

  await vi.waitFor(() => expect(splash.source.start).toHaveBeenCalledExactlyOnceWith(0, 0));
  splash.gesture("keydown");
  expect(splash.context.resume).toHaveBeenCalledOnce();
  sound.stop();
});

it("resumes within the gesture before the file arrives", async () => {
  const splash = setup("suspended");
  const sound = splash.start();

  splash.gesture();
  expect(splash.context.resume).toHaveBeenCalledOnce();
  expect(splash.source.start).not.toHaveBeenCalled();
  await Promise.resolve();
  splash.gesture("pointerup");
  expect(splash.context.resume).toHaveBeenCalledOnce();
  splash.finishDownload();

  await vi.waitFor(() => expect(splash.source.start).toHaveBeenCalledExactlyOnceWith(0, 0));
  sound.stop();
});

it("aborts a pending fetch on exit, closes the context, and drops gestures", async () => {
  const splash = setup("suspended");
  const sound = splash.start();

  splash.exit();
  sound.update();
  splash.gesture();

  expect(splash.fetchAudio.mock.calls[0][1].signal?.aborted).toBe(true);
  expect(splash.context.close).toHaveBeenCalledOnce();
  expect(splash.context.resume).not.toHaveBeenCalled();
  const body = vi.spyOn(Response.prototype, "arrayBuffer");
  splash.finishDownload();
  await Promise.resolve();
  try {
    expect(body).not.toHaveBeenCalled();
    expect(splash.source.start).not.toHaveBeenCalled();
  } finally {
    body.mockRestore();
  }
});

it("stays silent if the download fails", async () => {
  const splash = setup();
  splash.start();
  splash.download.reject(new Error("network"));

  await vi.waitFor(() => expect(splash.context.close).toHaveBeenCalledOnce());
  expect(splash.source.start).not.toHaveBeenCalled();
});

it("stays silent if decoding fails", async () => {
  const splash = setup();
  splash.context.decodeAudioData.mockRejectedValue(new Error("invalid audio"));
  splash.start();
  splash.finishDownload();

  await vi.waitFor(() => expect(splash.context.close).toHaveBeenCalledOnce());
  expect(splash.source.start).not.toHaveBeenCalled();
});

it("fades for 0.65 seconds on exit and closes after the fade", async () => {
  vi.useFakeTimers();
  const splash = setup();
  const sound = splash.start();
  splash.finishDownload();
  await vi.waitFor(() => expect(splash.source.start).toHaveBeenCalledOnce());

  splash.exit();
  sound.update();

  expect(splash.gain.gain.linearRampToValueAtTime).toHaveBeenCalledExactlyOnceWith(0, 4.65);
  expect(splash.context.close).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(650);
  expect(splash.context.close).toHaveBeenCalledOnce();
});

it("closes immediately when stopped during the fade", async () => {
  vi.useFakeTimers();
  const splash = setup();
  const sound = splash.start();
  splash.finishDownload();
  await vi.waitFor(() => expect(splash.source.start).toHaveBeenCalledOnce());

  splash.exit();
  sound.update();
  sound.stop();

  expect(splash.context.close).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(650);
  expect(splash.context.close).toHaveBeenCalledOnce();
});

it("does not create an audio context or fetch the recording with reduced motion", () => {
  const splash = setup("running", true);
  splash.start();

  expect(splash.createContext).not.toHaveBeenCalled();
  expect(splash.fetchAudio).not.toHaveBeenCalled();
});

it("does not fetch the recording if the intro has already exited", () => {
  const splash = setup();
  splash.exit();
  splash.start();

  expect(splash.createContext).not.toHaveBeenCalled();
  expect(splash.fetchAudio).not.toHaveBeenCalled();
});

it("stays silent when creating the audio context throws", () => {
  const splash = setup();
  splash.createContext.mockImplementation(() => { throw new Error("unavailable"); });

  expect(splash.start).not.toThrow();
  expect(splash.fetchAudio).not.toHaveBeenCalled();
});

it("closes the context and aborts the download if resume rejects", async () => {
  const splash = setup("suspended");
  splash.context.resume.mockRejectedValue(new Error("blocked"));
  splash.start();

  splash.gesture();
  await vi.waitFor(() => expect(splash.context.close).toHaveBeenCalledOnce());
  expect(splash.fetchAudio.mock.calls[0][1].signal?.aborted).toBe(true);
  expect(splash.source.start).not.toHaveBeenCalled();
});

it("stays silent if decoding finishes after exit", async () => {
  const splash = setup();
  const decode = Promise.withResolvers<AudioBuffer>();
  splash.context.decodeAudioData.mockReturnValue(decode.promise);
  const sound = splash.start();
  splash.finishDownload();
  await vi.waitFor(() => expect(splash.context.decodeAudioData).toHaveBeenCalledOnce());

  splash.exit();
  sound.update();
  decode.resolve(splash.buffer);
  await decode.promise;

  expect(splash.source.start).not.toHaveBeenCalled();
});
