import '../styles/engine-lab.css';
import '../styles/equipment-ui-preview.css';
import { Application, Container, Sprite, Text } from 'pixi.js';
import {
  createEquipmentButtonTexture,
  createEquipmentPanel,
  createEquipmentSlotTexture,
  EQUIPMENT_SLOT_KEYS,
  loadEquipmentUiAtlas,
} from '../renderer/EquipmentUiAssets';

const host = document.querySelector<HTMLElement>('#equipment-ui-root');
if (!host) throw new Error('Missing #equipment-ui-root');

const app = new Application();
const root = new Container();
let resizeObserver: ResizeObserver | undefined;

async function mount(): Promise<void> {
  await app.init({
    background: '#160d23',
    antialias: true,
    autoDensity: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    resizeTo: host!,
  });
  host!.replaceChildren(app.canvas);
  app.stage.addChild(root);
  await loadEquipmentUiAtlas();

  const panel = await createEquipmentPanel('panel-main', 690, 470);
  panel.position.set(30, 30);
  root.addChild(panel);

  const heading = new Text({
    text: '裝備／背包素材驗證',
    style: { fontFamily: 'serif', fontSize: 30, fill: '#ffe6bd', letterSpacing: 4 },
  });
  heading.position.set(250, 55);
  root.addChild(heading);

  const labels = ['頭飾', '項鍊', '服裝', '戒指', '耳環', '聖物'];
  for (let i = 0; i < EQUIPMENT_SLOT_KEYS.length; i += 1) {
    const texture = await createEquipmentSlotTexture(EQUIPMENT_SLOT_KEYS[i]);
    const sprite = new Sprite(texture);
    sprite.anchor.set(0.5);
    sprite.position.set(145 + (i % 3) * 205, 190 + Math.floor(i / 3) * 145);
    sprite.width = 104;
    sprite.height = 104;
    root.addChild(sprite);
    const label = new Text({
      text: labels[i],
      style: { fontFamily: 'serif', fontSize: 19, fill: '#f7dfb5' },
    });
    label.anchor.set(0.5, 0);
    label.position.set(sprite.x, sprite.y + 56);
    root.addChild(label);
  }

  const buttonStates = ['normal', 'hover', 'active', 'disabled'] as const;
  for (let i = 0; i < buttonStates.length; i += 1) {
    const texture = await createEquipmentButtonTexture('enhance', buttonStates[i]);
    const sprite = new Sprite(texture);
    sprite.anchor.set(0.5);
    sprite.position.set(160 + i * 150, 440);
    sprite.width = 132;
    sprite.height = 42;
    root.addChild(sprite);
  }

  const resize = (): void => {
    const scale = Math.min(host!.clientWidth / 750, host!.clientHeight / 560);
    root.scale.set(scale);
    root.position.set(
      Math.max(0, (host!.clientWidth - 750 * scale) / 2),
      Math.max(0, (host!.clientHeight - 560 * scale) / 2),
    );
  };
  resize();
  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host!);
}

mount().catch((error: unknown) => {
  console.error('Equipment UI atlas preview failed:', error);
  host!.textContent = '裝備 UI 素材載入失敗，請查看 Console。';
});

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    resizeObserver?.disconnect();
    app.destroy(true, { children: true });
  });
}
