export interface InputCapabilities {
  readonly coarsePointer: boolean;
  readonly hover: boolean;
}

export function needsKeyboard({
  coarsePointer,
  hover,
}: InputCapabilities): boolean {
  return coarsePointer && !hover;
}

export function detectInputCapabilities(win: Window): InputCapabilities {
  return {
    coarsePointer: win.matchMedia('(pointer: coarse)').matches,
    hover: win.matchMedia('(hover: hover)').matches,
  };
}
