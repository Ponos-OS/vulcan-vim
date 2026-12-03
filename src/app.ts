import { msToNextBlinkEdge, cursorVisible } from './anim/blink.ts';
import { createAnimator } from './anim/animator.ts';
import { createEmbers } from './anim/embers.ts';
import { browserScheduler, createLoop, type FrameResult } from './anim/loop.ts';
import { createQualityController } from './anim/quality.ts';
import { createGame } from './game.ts';
import { loadWorld } from './levels/load.ts';
import { backdropFor } from './render/backdrop.ts';
import { readPalette } from './render/palette.ts';
import { createRenderer } from './render/renderer.ts';
import { shouldPreventDefault, toKey } from './ui/input.ts';
import { detectInputCapabilities, needsKeyboard } from './ui/keyboard.ts';

const STAGE_MAX = { width: 1280, height: 720 } as const;
const STAGE_MARGIN = 32;
const EMBER_FRAME_MS = 33;
const MAX_FRAME_DELTA_MS = 100;
const RESIZE_DEBOUNCE_MS = 150;
const STARTING_WORLD = 1;

function showMessage(root: HTMLElement, text: string): void {
  const message = document.createElement('p');
  message.className = 'message';
  message.textContent = text;
  root.replaceChildren(message);
}

export async function startApp(root: HTMLElement): Promise<void> {
  if (needsKeyboard(detectInputCapabilities(window))) {
    showMessage(root, 'Vulcan Vim needs a physical keyboard.');
    return;
  }

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const backdrop = backdropFor(STARTING_WORLD);
  const style = document.documentElement.style;
  style.setProperty('--surface', backdrop.surface);
  const rootStyle = getComputedStyle(document.documentElement);
  const palette = readPalette((name) => rootStyle.getPropertyValue(name));

  const canvas = document.createElement('canvas');
  root.replaceChildren(canvas);
  const renderer = createRenderer({ canvas, palette, backdrop });

  const world = await loadWorld(STARTING_WORLD).catch(() => undefined);
  if (!world) {
    showMessage(root, 'Could not load the levels. Please reload the page.');
    return;
  }

  const animator = createAnimator({ reducedMotion });
  const embers = createEmbers();
  const quality = createQualityController();
  let lastFrameAt = 0;
  let wasAnimating = false;

  function frame(now: number): FrameResult {
    const delta = Math.min(now - lastFrameAt, MAX_FRAME_DELTA_MS);
    lastFrameAt = now;

    const animating = animator.update(now);
    if (animating && wasAnimating) quality.record(delta);
    wasAnimating = animating;

    embers.step(delta, !reducedMotion && quality.embersEnabled);
    renderer.draw({
      cursor: animator.cursor,
      bumpOffset: animator.bumpOffset,
      pops: animator.pops,
      collected: game.collected,
      cursorVisible: reducedMotion || cursorVisible(now, game.lastInputAt),
      embers: embers.particles,
    });

    if (animating) return { animating: true };
    if (embers.isActive())
      return { animating: false, wakeInMs: EMBER_FRAME_MS };
    if (reducedMotion) return { animating: false };
    return {
      animating: false,
      wakeInMs: msToNextBlinkEdge(now, game.lastInputAt) + 1,
    };
  }

  const loop = createLoop(browserScheduler, frame);

  function fitStage(): void {
    renderer.resize(
      Math.min(window.innerWidth - STAGE_MARGIN, STAGE_MAX.width),
      Math.min(window.innerHeight - STAGE_MARGIN, STAGE_MAX.height),
      Math.min(window.devicePixelRatio, 2),
    );
  }
  fitStage();

  const game = createGame({
    levels: world.levels,
    animator,
    renderer,
    now: () => performance.now(),
    later: (callback, ms) => void window.setTimeout(callback, ms),
    wake: () => loop.request(),
  });

  window.addEventListener('keydown', (event) => {
    const key = toKey(event);
    if (key === undefined) return;
    if (shouldPreventDefault(event, key, game.allows)) event.preventDefault();
    game.handleKey(key, performance.now());
  });

  let resizeTimer: number | undefined;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      fitStage();
      loop.request();
    }, RESIZE_DEBOUNCE_MS);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) loop.pause();
    else loop.resume();
  });

  loop.request();
}
