export interface AdsConfig {
  readonly client: string | undefined;
  readonly slot: string | undefined;
}

export interface Ads {
  readonly element: HTMLElement;
  load(): void;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

const SCRIPT_URL =
  'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
const IDLE_TIMEOUT_MS = 3000;

export function createAds(config: AdsConfig): Ads {
  const element = document.createElement('aside');
  element.className = 'ads';
  element.setAttribute('aria-label', 'Advertisement');
  const { client, slot } = config;
  if (!client || !slot) {
    element.hidden = true;
    return { element, load() {} };
  }

  let loaded = false;
  return {
    element,
    load() {
      if (loaded) {
        return;
      }
      loaded = true;
      const unit = document.createElement('ins');
      unit.className = 'adsbygoogle';
      unit.dataset['adClient'] = client;
      unit.dataset['adSlot'] = slot;
      element.append(unit);

      const script = document.createElement('script');
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = `${SCRIPT_URL}?client=${encodeURIComponent(client)}`;
      document.head.append(script);

      (window.adsbygoogle ??= []).push({});
    },
  };
}

export function loadAdsWhenReady(ads: Ads): void {
  const events = ['keydown', 'pointerdown'] as const;
  const start = (): void => {
    for (const name of events) {
      window.removeEventListener(name, start);
    }
    ads.load();
  };
  for (const name of events) {
    window.addEventListener(name, start, { once: true });
  }
  const requestIdle: Window['requestIdleCallback'] | undefined =
    window.requestIdleCallback?.bind(window);
  if (requestIdle) {
    requestIdle(start, { timeout: IDLE_TIMEOUT_MS });
    return;
  }
  window.setTimeout(start, IDLE_TIMEOUT_MS);
}
