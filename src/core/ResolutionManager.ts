export interface ViewportLayout {
  readonly scale: number;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly width: number;
  readonly height: number;
}

/**
 * Fits a fixed logical game canvas inside any screen without stretching it.
 * The unused area becomes letterbox space instead of distorting artwork.
 */
export class ResolutionManager {
  constructor(
    readonly designWidth = 750,
    readonly designHeight = 1334,
  ) {
    if (designWidth <= 0 || designHeight <= 0) {
      throw new Error('ResolutionManager: design dimensions must be positive');
    }
  }

  calculate(viewWidth: number, viewHeight: number): ViewportLayout {
    const width = Math.max(0, viewWidth);
    const height = Math.max(0, viewHeight);

    if (!width || !height) {
      return { scale: 0, offsetX: 0, offsetY: 0, width, height };
    }

    const scale = Math.min(width / this.designWidth, height / this.designHeight);
    const scaledWidth = this.designWidth * scale;
    const scaledHeight = this.designHeight * scale;

    return {
      scale,
      offsetX: (width - scaledWidth) / 2,
      offsetY: (height - scaledHeight) / 2,
      width,
      height,
    };
  }
}
