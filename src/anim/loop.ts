export interface Scheduler {
  requestFrame(callback: (now: number) => void): number;
  cancelFrame(id: number): void;
  setTimer(callback: () => void, ms: number): number;
  clearTimer(id: number): void;
}

export interface FrameResult {
  readonly animating: boolean;
  readonly wakeInMs?: number;
}

export interface Loop {
  request(): void;
  pause(): void;
  resume(): void;
}

export function createLoop(
  scheduler: Scheduler,
  frame: (now: number) => FrameResult,
): Loop {
  let frameId: number | undefined;
  let timerId: number | undefined;
  let paused = false;

  function cancelTimer(): void {
    if (timerId === undefined) {
      return;
    }
    scheduler.clearTimer(timerId);
    timerId = undefined;
  }

  function request(): void {
    if (paused || frameId !== undefined) {
      return;
    }
    cancelTimer();
    frameId = scheduler.requestFrame(run);
  }

  function run(now: number): void {
    frameId = undefined;
    const result = frame(now);
    if (result.animating) {
      return request();
    }
    if (result.wakeInMs === undefined) {
      return;
    }
    timerId = scheduler.setTimer(() => {
      timerId = undefined;
      request();
    }, result.wakeInMs);
  }

  return {
    request,
    pause() {
      paused = true;
      cancelTimer();
      if (frameId === undefined) {
        return;
      }
      scheduler.cancelFrame(frameId);
      frameId = undefined;
    },
    resume() {
      paused = false;
      request();
    },
  };
}

export const browserScheduler: Scheduler = {
  requestFrame: (callback) => requestAnimationFrame(callback),
  cancelFrame: (id) => cancelAnimationFrame(id),
  setTimer: (callback, ms) => window.setTimeout(callback, ms),
  clearTimer: (id) => window.clearTimeout(id),
};
