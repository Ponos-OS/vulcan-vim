import { describe, expect, it } from 'vitest';

import { createLoop, type FrameResult, type Scheduler } from './loop.ts';

function fakeScheduler() {
  const frames = new Map<number, (now: number) => void>();
  const timers = new Map<number, () => void>();
  let next = 1;
  const scheduler: Scheduler = {
    requestFrame: (callback) => (frames.set(next, callback), next++),
    cancelFrame: (id) => void frames.delete(id),
    setTimer: (callback) => (timers.set(next, callback), next++),
    clearTimer: (id) => void timers.delete(id),
  };
  return {
    scheduler,
    frames,
    timers,
    runFrame(now = 0) {
      const [id, callback] = [...frames][0] ?? [];
      if (id === undefined || !callback) {
        throw new Error('no frame pending');
      }
      frames.delete(id);
      callback(now);
    },
    fireTimer() {
      const [id, callback] = [...timers][0] ?? [];
      if (id === undefined || !callback) {
        throw new Error('no timer pending');
      }
      timers.delete(id);
      callback();
    },
  };
}

function setup(results: FrameResult[]) {
  const fake = fakeScheduler();
  let calls = 0;
  const loop = createLoop(fake.scheduler, () => {
    calls++;
    return results.shift() ?? { animating: false };
  });
  return { fake, loop, calls: () => calls };
}

describe('render loop', () => {
  it('does nothing until a frame is requested', () => {
    const { fake } = setup([]);

    expect(fake.frames.size).toBe(0);
    expect(fake.timers.size).toBe(0);
  });

  it('schedules a single frame however often it is requested', () => {
    const { fake, loop } = setup([]);

    loop.request();
    loop.request();

    expect(fake.frames.size).toBe(1);
  });

  it('keeps asking for frames while animating, then goes idle', () => {
    const { fake, loop } = setup([{ animating: true }, { animating: false }]);

    loop.request();
    fake.runFrame();
    expect(fake.frames.size).toBe(1);
    fake.runFrame();

    expect(fake.frames.size).toBe(0);
    expect(fake.timers.size).toBe(0);
  });

  it('sleeps on a timer and wakes with a frame', () => {
    const { fake, loop } = setup([{ animating: false, wakeInMs: 33 }]);

    loop.request();
    fake.runFrame();
    expect(fake.timers.size).toBe(1);
    fake.fireTimer();

    expect(fake.frames.size).toBe(1);
  });

  it('replaces a pending timer when input arrives', () => {
    const { fake, loop } = setup([{ animating: false, wakeInMs: 500 }]);
    loop.request();
    fake.runFrame();

    loop.request();

    expect(fake.timers.size).toBe(0);
    expect(fake.frames.size).toBe(1);
  });

  it('stops everything while paused and resumes with a frame', () => {
    const { fake, loop } = setup([]);
    loop.request();

    loop.pause();
    loop.request();
    expect(fake.frames.size).toBe(0);

    loop.resume();
    expect(fake.frames.size).toBe(1);
  });

  it('cancels a pending timer when paused', () => {
    const { fake, loop } = setup([{ animating: false, wakeInMs: 500 }]);
    loop.request();
    fake.runFrame();

    loop.pause();

    expect(fake.timers.size).toBe(0);
  });
});
