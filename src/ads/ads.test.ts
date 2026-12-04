// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createAds, loadAdsWhenReady } from './ads.ts';

const config = { client: 'ca-pub-123', slot: '456' };

afterEach(() => {
  document.head.replaceChildren();
  delete window.adsbygoogle;
  vi.useRealTimers();
});

describe('createAds', () => {
  it('stays hidden when the client or slot is missing', () => {
    expect(createAds({ client: undefined, slot: '456' }).element.hidden).toBe(
      true,
    );
    expect(createAds({ client: 'ca-pub-123', slot: '' }).element.hidden).toBe(
      true,
    );
  });

  it('never loads anything when it is not configured', () => {
    const ads = createAds({ client: undefined, slot: undefined });

    ads.load();

    expect(document.head.querySelector('script')).toBeNull();
    expect(window.adsbygoogle).toBeUndefined();
  });

  it('reserves its slot without loading the script up front', () => {
    const ads = createAds(config);

    expect(ads.element.hidden).toBe(false);
    expect(document.head.querySelector('script')).toBeNull();
  });

  it('adds the ad unit and the script on load', () => {
    const ads = createAds(config);

    ads.load();

    const unit = ads.element.querySelector('ins.adsbygoogle') as HTMLElement;
    expect(unit.dataset['adClient']).toBe('ca-pub-123');
    expect(unit.dataset['adSlot']).toBe('456');
    const script = document.head.querySelector('script') as HTMLScriptElement;
    expect(script.src).toContain('adsbygoogle.js?client=ca-pub-123');
    expect(script.async).toBe(true);
    expect(window.adsbygoogle).toHaveLength(1);
  });

  it('loads only once', () => {
    const ads = createAds(config);

    ads.load();
    ads.load();

    expect(document.head.querySelectorAll('script')).toHaveLength(1);
    expect(ads.element.querySelectorAll('ins')).toHaveLength(1);
  });
});

describe('loadAdsWhenReady', () => {
  it('loads on the first key press', () => {
    const ads = { element: document.createElement('aside'), load: vi.fn() };
    loadAdsWhenReady(ads);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'j' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k' }));

    expect(ads.load).toHaveBeenCalledTimes(1);
  });

  it('loads on idle when nobody interacts', () => {
    vi.useFakeTimers();
    const ads = { element: document.createElement('aside'), load: vi.fn() };
    loadAdsWhenReady(ads);

    vi.advanceTimersByTime(3000);

    expect(ads.load).toHaveBeenCalledTimes(1);
  });
});
