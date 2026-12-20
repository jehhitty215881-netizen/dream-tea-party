import { Application, Container, Graphics, Text } from 'pixi.js';
import { ResolutionManager } from '../core/ResolutionManager';

export class PixiApp {
  private readonly app = new Application();
  private readonly viewport = new ResolutionManager(750, 1334);
  private readonly scene = new Container();
  private readonly panel = new Graphics();
  private readonly ornament = new Graphics();
  private readonly heading = new Text({
    text: '夢境茶會',
    style: {
      fontFamily: '"Noto Serif TC", "Microsoft JhengHei", serif',
      fontSize: 58,
      fontWeight: 'bold',
      fill: 0xffe9c5,
      letterSpacing: 9,
    },
  });
  private readonly subtitle = new Text({
    text: 'PIXIJS V8 · DREAM TEA PARTY',
    style: {
      fontFamily: 'Arial, sans-serif',
      fontSize: 18,
      fill: 0xd9c3e8,
      letterSpacing: 3,
    },
  });
  private readonly status = new Text({
    text: '渲染核心已啟動',
    style: {
      fontFamily: '"Noto Serif TC", "Microsoft JhengHei", serif',
      fontSize: 20,
      fill: 0xf3d28e,
    },
  });
  private observer?: ResizeObserver;

  async mount(host: HTMLElement): Promise<void> {
    await this.app.init({
      background: '#100a19',
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      resizeTo: host,
    });

    this.app.stage.addChild(this.scene);
    this.scene.addChild(this.panel, this.ornament, this.heading, this.subtitle, this.status);
    host.replaceChildren(this.app.canvas);
    this.layout(host.clientWidth, host.clientHeight);

    this.observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      this.layout(entry.contentRect.width, entry.contentRect.height);
    });
    this.observer.observe(host);
  }

  destroy(): void {
    this.observer?.disconnect();
    this.app.destroy(true, { children: true });
  }

  private layout(width: number, height: number): void {
    const frame = this.viewport.calculate(width, height);
    if (!frame.scale) return;

    this.scene.scale.set(frame.scale);
    this.scene.position.set(frame.offsetX, frame.offsetY);

    this.panel.clear()
      .roundRect(34, 34, 682, 1266, 28)
      .fill({ color: 0x21132f, alpha: 0.42 })
      .stroke({ color: 0x9d7a53, width: 2, alpha: 0.9 })
      .roundRect(48, 48, 654, 1238, 22)
      .stroke({ color: 0xd9bd8b, width: 1, alpha: 0.52 });

    this.ornament.clear()
      .moveTo(86, 150).lineTo(150, 86).lineTo(235, 86)
      .moveTo(664, 150).lineTo(600, 86).lineTo(515, 86)
      .moveTo(86, 1184).lineTo(150, 1248).lineTo(235, 1248)
      .moveTo(664, 1184).lineTo(600, 1248).lineTo(515, 1248)
      .stroke({ color: 0xf0d6a7, width: 2, alpha: 0.8 })
      .circle(375, 330, 3).fill({ color: 0xf3d28e })
      .circle(375, 1004, 3).fill({ color: 0xf3d28e });

    this.heading.anchor.set(0.5);
    this.heading.position.set(375, 570);

    this.subtitle.anchor.set(0.5);
    this.subtitle.position.set(375, 635);

    this.status.anchor.set(0.5);
    this.status.position.set(375, 715);
  }
}
