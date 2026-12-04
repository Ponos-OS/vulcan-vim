import { msToNextBlinkEdge, cursorVisible } from './anim/blink.ts';
import { createAnimator } from './anim/animator.ts';
import { createEmbers } from './anim/embers.ts';
import { browserScheduler, createLoop, type FrameResult } from './anim/loop.ts';
import { createQualityController } from './anim/quality.ts';
import { createAds, loadAdsWhenReady } from './ads/ads.ts';
import { attempt } from './core/result.ts';
import { parseLevelId } from './core/level/level-id.ts';
import { stars } from './core/level/stars.ts';
import { createGame, type Game, type GameView } from './game.ts';
import { loadWorlds } from './levels/load.ts';
import { readPalette } from './render/palette.ts';
import { createRenderer } from './render/renderer.ts';
import {
  isUnlocked,
  recordClear,
  rename,
  setCurrent,
  type SaveData,
} from './save/save.ts';
import { createSaveStore, type StorageLike } from './save/store.ts';
import { createDialogue } from './ui/dialogue.ts';
import { formatTime, progressText } from './ui/format.ts';
import { createFooter } from './ui/footer.ts';
import { createHud } from './ui/hud.ts';
import { routeKey, shouldPreventDefault, toKey } from './ui/input.ts';
import { detectInputCapabilities, needsKeyboard } from './ui/keyboard.ts';
import { BODY_NAMES, createGalaxy, type GalaxyBody } from './ui/galaxy.ts';
import { createMenu } from './ui/menu.ts';
import { createMoons } from './ui/moons.ts';
import { createWelcome } from './ui/welcome.ts';

const STAGE_MAX = { width: 1280, height: 720 } as const;
const STAGE_MARGIN = 32;
const EMBER_FRAME_MS = 33;
const MAX_FRAME_DELTA_MS = 100;
const RESIZE_DEBOUNCE_MS = 150;
const SAVED_NOTICE_MS = 2000;
const STOPWATCH_REFRESH_MS = 100;

function browserStorage(): StorageLike | undefined {
  const storage = attempt(() => window.localStorage);
  return storage.ok ? storage.value : undefined;
}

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
  const rootStyle = getComputedStyle(document.documentElement);
  const palette = readPalette((name) => rootStyle.getPropertyValue(name));
  if (!palette.ok) {
    showMessage(root, 'Could not read the theme. Please reload the page.');
    return;
  }

  const canvas = document.createElement('canvas');
  const dialogue = createDialogue();
  const welcome = createWelcome();
  const stage = document.createElement('div');
  stage.className = 'stage';
  const hud = createHud({
    onRename: (name) => {
      save = rename(save, name);
      refresh();
    },
    onSave: () => saveNow(),
  });
  const menu = createMenu({
    onSelect: (levelId) => {
      if (!isUnlocked(levelIds, save, levelId)) {
        return;
      }
      closeMenu();
      game?.goTo(levelId);
    },
    onClose: () => closeMenu(),
  });
  const moons = createMoons({
    onSelect: (levelId) => {
      if (!isUnlocked(levelIds, save, levelId)) {
        return;
      }
      closeMenu();
      game?.goTo(levelId);
    },
    onClose: () => closeMenu(),
  });
  const miniGalaxy = createGalaxy(
    { onWorld: (world) => openWorld(world) },
    'mini',
  );
  stage.append(
    canvas,
    welcome.element,
    dialogue.element,
    menu.element,
    moons.element,
  );
  const ads = createAds({
    client: import.meta.env.VITE_ADSENSE_CLIENT,
    slot: import.meta.env.VITE_ADSENSE_SLOT,
  });
  const footer = createFooter();
  root.replaceChildren(
    hud.element,
    stage,
    miniGalaxy.element,
    ads.element,
    footer,
  );
  const rendering = createRenderer({ canvas, palette: palette.value });
  if (!rendering.ok) {
    showMessage(root, 'Your browser cannot draw the game canvas.');
    return;
  }
  const renderer = rendering.value;

  const worlds = await loadWorlds();
  if (!worlds.ok) {
    showMessage(root, 'Could not load the levels. Please reload the page.');
    return;
  }

  const loadedWorlds = worlds.value;
  const allLevels = loadedWorlds.flatMap((file) => file.levels);
  const levelIds = allLevels.map((level) => level.id);

  const store = createSaveStore(browserStorage());
  let save: SaveData = store.load();
  let unsaved = false;
  let savedNotice = false;
  let savedTimer: number | undefined;
  let game: Game | undefined;
  let stopwatch: number | undefined;
  const firstVisit = !store.exists();

  function persist(): boolean {
    unsaved = !store.write(save).ok;
    return !unsaved;
  }

  function saveNow(): void {
    if (persist()) {
      savedNotice = true;
      window.clearTimeout(savedTimer);
      savedTimer = window.setTimeout(() => {
        savedNotice = false;
        refresh();
      }, SAVED_NOTICE_MS);
    }
    refresh();
  }

  function notice(view: GameView): string {
    if (unsaved) {
      return 'Unsaved: storage unavailable';
    }
    if (savedNotice) {
      return 'Saved';
    }
    if (view.snapped) {
      return 'Too many keys! Back to the start of that jump';
    }
    if (view.caught) {
      return 'Caught! Back to the start of the room';
    }
    return view.status === 'finished' ? 'More levels soon' : '';
  }

  function syncStopwatch(view: GameView): void {
    const running = view.elapsedMs !== undefined && view.status === 'playing';
    if (running && stopwatch === undefined) {
      stopwatch = window.setInterval(refresh, STOPWATCH_REFRESH_MS);
    } else if (!running && stopwatch !== undefined) {
      window.clearInterval(stopwatch);
      stopwatch = undefined;
    }
  }

  function refresh(): void {
    if (!game) {
      return;
    }
    const view = game.view;
    hud.update({
      levelId: view.levelId,
      levelName: game.level.name,
      keystrokes: view.keystrokes,
      par: view.par,
      lastKey: view.lastKey,
      lastKeyLocked: view.lastKeyLocked,
      progress: progressText(view.progress, view.room),
      time: view.elapsedMs === undefined ? '' : formatTime(view.elapsedMs),
      playerName: save.name,
      notice: notice(view),
    });
    dialogue.show(view.dialogue, save.name);
    miniGalaxy.update(galaxyModel());
    miniGalaxy.element.hidden = menu.isOpen || moons.isOpen;
    syncStopwatch(view);
  }

  function galaxyModel(): GalaxyBody[] {
    const current = game && parseLevelId(game.view.levelId)?.world;
    return BODY_NAMES.map((name, index) => {
      const number = index + 1;
      const first = loadedWorlds.find((file) => file.worldNumber === number)
        ?.levels[0];
      return {
        number,
        name,
        open: first !== undefined && isUnlocked(levelIds, save, first.id),
        current: number === current,
      };
    });
  }

  function openWorld(world: number): void {
    const file = loadedWorlds.find((entry) => entry.worldNumber === world);
    if (!file || !isUnlocked(levelIds, save, file.levels[0]?.id ?? '')) {
      return;
    }
    const current = game?.view.levelId;
    const next = file.levels.find(
      (level) =>
        !(level.id in save.levels) && isUnlocked(levelIds, save, level.id),
    );
    miniGalaxy.element.hidden = true;
    moons.open({
      body: (BODY_NAMES[world - 1] ?? '').toLowerCase(),
      name: file.name,
      levels: file.levels.map((level) => ({
        id: level.id,
        name: level.name,
        stars: save.levels[level.id]?.stars ?? 0,
        time: save.levels[level.id]?.time,
        locked: !isUnlocked(levelIds, save, level.id),
        current: level.id === current,
        next: level.id === next?.id,
        big: level.type === 'boss' || level.type === 'gauntlet',
      })),
    });
  }

  function openMenu(): void {
    if (!game) {
      return;
    }
    miniGalaxy.element.hidden = true;
    moons.close();
    const current = game.view.levelId;
    menu.open({
      worlds: loadedWorlds.map((file) => ({
        name: file.name,
        levels: file.levels.map((level) => ({
          id: level.id,
          name: level.name,
          stars: save.levels[level.id]?.stars ?? 0,
          time: save.levels[level.id]?.time,
          locked: !isUnlocked(levelIds, save, level.id),
          current: level.id === current,
        })),
      })),
    });
  }

  function closeMenu(): void {
    menu.close();
    moons.close();
    miniGalaxy.element.hidden = false;
    loop.request();
  }

  function resumeAt(): string | undefined {
    return isUnlocked(levelIds, save, save.current) ? save.current : undefined;
  }

  const animator = createAnimator({ reducedMotion });
  const embers = createEmbers();
  const quality = createQualityController();
  let lastFrameAt = 0;
  let wasAnimating = false;

  function soonest(...times: (number | undefined)[]): number | undefined {
    const known = times.filter((time): time is number => time !== undefined);
    return known.length === 0 ? undefined : Math.min(...known);
  }

  function frame(now: number): FrameResult {
    const delta = Math.min(now - lastFrameAt, MAX_FRAME_DELTA_MS);
    lastFrameAt = now;

    const current = game;
    if (!current) {
      return { animating: false };
    }

    current.tick(now);
    const animating = animator.update(now);
    if (animating && wasAnimating) {
      quality.record(delta);
    }
    wasAnimating = animating;

    embers.step(delta, !reducedMotion && quality.embersEnabled);
    renderer.draw({
      cursor: animator.cursor,
      bumpOffset: animator.bumpOffset,
      pops: animator.pops,
      collected: current.collected,
      hazards: current.hazards.map((cell, index) => ({
        x: cell.col,
        y: cell.row,
        style: current.hazardStyles[index],
      })),
      targets: current.targets.map((cell) => ({ x: cell.col, y: cell.row })),
      cursorVisible: reducedMotion || cursorVisible(now, current.lastInputAt),
      embers: embers.particles,
    });

    if (animating) {
      return { animating: true };
    }
    const wakeIn = soonest(
      embers.isActive() ? EMBER_FRAME_MS : undefined,
      current.nextTickIn(now),
      reducedMotion
        ? undefined
        : msToNextBlinkEdge(now, current.lastInputAt) + 1,
    );
    return wakeIn === undefined
      ? { animating: false }
      : { animating: false, wakeInMs: wakeIn };
  }

  const loop = createLoop(browserScheduler, frame);

  function fitStage(): void {
    renderer.resize(
      Math.min(
        window.innerWidth - STAGE_MARGIN - ads.element.offsetWidth,
        STAGE_MAX.width,
      ),
      Math.min(
        window.innerHeight -
          STAGE_MARGIN -
          hud.element.offsetHeight -
          footer.offsetHeight,
        STAGE_MAX.height,
      ),
      Math.min(window.devicePixelRatio, 2),
    );
  }
  fitStage();

  game = createGame({
    levels: allLevels,
    startAt: resumeAt(),
    listener: {
      levelStarted: (level) => {
        save = setCurrent(save, level.id);
        persist();
      },
      levelCompleted: (level, keystrokes, elapsedMs) => {
        const par = game?.view.par ?? keystrokes;
        save = recordClear(
          save,
          level.id,
          keystrokes,
          stars(keystrokes, par),
          elapsedMs === undefined
            ? undefined
            : Math.max(Math.round(elapsedMs), 1),
        );
        persist();
      },
      changed: refresh,
    },
    animator,
    renderer,
    now: () => performance.now(),
    later: (callback, ms) => void window.setTimeout(callback, ms),
    wake: () => loop.request(),
  });

  refresh();
  fitStage();
  loadAdsWhenReady(ads);
  if (firstVisit) {
    welcome.show();
  }

  window.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement) {
      return;
    }
    const route = routeKey(event, menu.isOpen || moons.isOpen);
    if (route === 'toggle-menu' || route === 'close-menu') {
      event.preventDefault();
      if (route === 'toggle-menu' && !menu.isOpen && !moons.isOpen) {
        openMenu();
      } else {
        closeMenu();
      }
      return;
    }
    if (route === 'menu') {
      return;
    }
    const key = toKey(event);
    if (key === undefined) {
      return;
    }
    const current = game;
    if (!current) {
      return;
    }
    welcome.hide();
    if (shouldPreventDefault(event, key, current.allows)) {
      event.preventDefault();
    }
    current.handleKey(key, performance.now());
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
    if (document.hidden) {
      loop.pause();
    } else {
      loop.resume();
    }
  });

  loop.request();
}
