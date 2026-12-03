const DEFAULT_BUDGET_MS = 20;
const DEFAULT_WINDOW = 30;

export interface QualityController {
  record(frameMs: number): void;
  readonly embersEnabled: boolean;
}

export function createQualityController(
  budgetMs = DEFAULT_BUDGET_MS,
  windowSize = DEFAULT_WINDOW,
): QualityController {
  const samples: number[] = [];
  let degraded = false;

  return {
    record(frameMs) {
      if (degraded) {
        return;
      }
      samples.push(frameMs);
      if (samples.length < windowSize) {
        return;
      }
      const average = samples.reduce((sum, ms) => sum + ms, 0) / samples.length;
      if (average > budgetMs) {
        degraded = true;
      }
      samples.shift();
    },
    get embersEnabled() {
      return !degraded;
    },
  };
}
