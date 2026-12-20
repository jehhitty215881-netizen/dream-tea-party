import '../styles/equipment-ui-preview.css';
import { Application, Container, Sprite, Text } from 'pixi.js';
import { createEquipmentPanel, loadEquipmentUiAtlas, EQUIPMENT_NINE_SLICE } from '../renderer/EquipmentUiAssets';

const hostElement = document.querySelector<HTMLElement>('#equipment-ui-root');
if (!hostElement) throw new Error('Missing #equipment-ui-root');
const host: HTMLElement = hostElement;

const DESIGN_WIDTH = 750;
const DESIGN_HEIGHT = 2200;
const app = new Application();
const root = new Container();
let resizeObserver: ResizeObserver | undefined;

function addText(text: string, x: number, y: number, size = 18): void {
  const label = new Text({
    text,
    style: { fontFamily: 'serif', fontSize: size, fill: '#f7dfb5', letterSpacing: 1 },
  });
  label.anchor.set(0.5);
  label.position.set(x, y);
  root.addChild(label);
}

function addSprite(texture: import('pixi.js').Texture, x: number, y: number, width: number, height: number): void {
  const sprite = new Sprite(texture);
  sprite.anchor.set(0.5);
  sprite.position.set(x, y);
  sprite.width = width;
  sprite.height = height;
  root.addChild(sprite);
}

function resize(): void {
  const scale = Math.min(host.clientWidth / DESIGN_WIDTH, 1);
  root.scale.set(scale);
  root.position.set((host.clientWidth - DESIGN_WIDTH * scale) / 2, 0);
  app.renderer.resize(host.clientWidth, host.clientHeight);
  app.canvas.style.width = '100%';
  app.canvas.style.height = '100%';
}

async function mount(): Promise<void> {
  await app.init({
    width: DESIGN_WIDTH,
    height: DESIGN_HEIGHT,
    background: '#160d23',
    antialias: true,
    autoDensity: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
  });
  host.replaceChildren(app.canvas);
  app.stage.addChild(root);

  const atlas = await loadEquipmentUiAtlas();
  const texture = (key: string) => {
    const item = atlas.textures[key];
    if (!item) throw new Error(`Missing Atlas sprite: ${key}`);
    return item;
  };

  const mainPanel = await createEquipmentPanel('panel-main', 690, 2150);
  mainPanel.position.set(30, 20);
  root.addChild(mainPanel);
  addText('夢境茶會｜裝備／背包素材驗證', 375, 62, 27);
  addText('六個正式裝備槽位', 375, 118, 19);

  const slotKeys = ['head', 'necklace', 'clothing', 'ring', 'earrings', 'relic'];
  const slotNames = ['頭飾', '項鍊', '服裝', '戒指', '耳環', '聖物'];
  for (let i = 0; i < slotKeys.length; i += 1) {
    const x = 145 + (i % 3) * 230;
    const y = 225 + Math.floor(i / 3) * 145;
    addSprite(texture('slot-equipped'), x, y, 112, 112);
    addSprite(texture(`slot-${slotKeys[i]}`), x, y, 78, 78);
    addText(slotNames[i], x, y + 66, 16);
  }

  addText('9-slice 元件實際縮放驗證｜寬版 × 高版', 375, 390, 18);
  const nineSliceKeys = Object.keys(EQUIPMENT_NINE_SLICE) as Array<keyof typeof EQUIPMENT_NINE_SLICE>;
  for (let i = 0; i < nineSliceKeys.length; i += 1) {
    const key = nineSliceKeys[i];
    const y = 445 + i * 190;
    addText(key, 92, y + 2, 12);
    const wide = await createEquipmentPanel(key, 260, 150);
    wide.anchor.set(0.5);
    wide.position.set(300, y);
    root.addChild(wide);
    const tall = await createEquipmentPanel(key, 160, 260);
    tall.anchor.set(0.5);
    tall.position.set(570, y);
    root.addChild(tall);
  }

  addText('操作按鈕四態（Normal／Hover／Active／Disabled）', 375, 1810, 17);
  const actions = ['enhance', 'equip-all', 'unequip-all', 'manage'];
  const states = ['normal', 'hover', 'active', 'disabled'];
  const stateNames = ['一般', '懸停', '按下', '停用'];
  for (let row = 0; row < actions.length; row += 1) {
    addText(actions[row], 58, 1850 + row * 54, 12);
    for (let col = 0; col < states.length; col += 1) {
      addSprite(texture(`${actions[row]}--${states[col]}`), 175 + col * 145, 1270 + row * 54, 132, 40);
      if (row === 0) addText(stateNames[col], 175 + col * 145, 1880, 11);
    }
  }

  addText('元素標記', 120, 2065, 15);
  const elements = ['fire', 'water', 'wind', 'thunder', 'light', 'dark'];
  for (let i = 0; i < elements.length; i += 1) {
    addSprite(texture(`element-${elements[i]}`), 220 + i * 78, 2065, 54, 54);
  }
  addText('星級徽章', 120, 2120, 15);
  for (let i = 1; i <= 5; i += 1) {
    addSprite(texture(`rarity-star-${i}`), 220 + (i - 1) * 90, 2120, 76, 34);
  }
  addSprite(texture('lock'), 650, 2120, 36, 36);
  addSprite(texture('unlock'), 700, 2120, 36, 36);

  resize();
  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
}

mount().catch((error: unknown) => {
  console.error('Equipment UI atlas preview failed:', error);
  host.textContent = '裝備 UI 素材載入失敗。請重新整理或檢查網路後再試；遊戲本體不受影響。';
});

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    resizeObserver?.disconnect();
    app.destroy(true, { children: true });
  });
}
