import { Application, Container, Graphics, Text } from 'pixi.js';

export class PixiApp {
  private readonly app = new Application();
  private readonly scene = new Container();
  private readonly panel = new Graphics();
  private readonly ornament = new Graphics();
  private readonly heading = new Text({
    text: '夢境茶會',
    style: {
      fontFamily: 'Georgia, serif',
      fontSize:  thirtyTwo,
      fontWeight: 'bold',
      fill: 0xffe9c5,
      letterSpacing: 5,
    },
  });
  private readonly subtitle = new Text({
    text: 'PIXIJ S V8 · RENDERING FOUNDATION',
    style: {
      fontFamily: 'Arial, sans-serif',
      fontSize: 10,
      fill: 0xd9c3e8,
      letterSpacing: 2,
    },
  });
  private observer?: ResizeObserver;

  async mount(host: HTMLElement): Promise<void> {
    await this.app.init({
      background: '#160d23',
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      resizeTo: host,
    });

    this.app.stage.addChild(this.scene);
    this.scene.addChild(this.panel, this.ornament, this.heading, this.subtitle);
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
    if (!width || !height) return;

    const compact = width < 520;
    const panelWidth = Math.min(width - 32, 560);
    const panelHeight = Math.min(Math.max(height * 0.34, 190), 260);
    const x = (width - panelWidth) / 2;
    const y = (height - panelHeight) / 2;

    this.panel.clear()
      .roundRect(x, y, panelWidth, panelHeight, 22)
      .fill({ color: 0x39234e, alpha: 0.92 })
      .stroke({ color: 0xd9bd8b, width: 2, alpha: 0.95 });

    this.ornament.clear()
      .circle(width / 2, y + 22, 4)
      .fill({ color: 0xf3d28e })
      .circle(width / 2, y + panelHeight - 22, 4)
      .fill({ color: 0xf3d28e });

    this.heading.anchor.set(0.5);
    this.heading.style.fontSize = compact ? 28 : 34;
    this.heading.position.set(width / 2, height / 2 - 12);

    this.subtitle.anchor.set(0.5);
    this.subtitle.position.set(width / 2, height / 2 + 28);
  }
}

const thirtyTwo = 32;
