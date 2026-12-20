import '../styles/equipment-ui-preview.css';
import { Application, Container, Sprite, Text } from 'pixi.js';
import { createEquipmentPanel, loadEquipmentUiAtlas } from '../renderer/EquipmentUiAssets';

const hostElement = document.querySelector<HTMLElement>('#equipment-ui-root');
if (!hostElement) throw new Error('Missing #equipment-ui-root');
const host: HTMLElement = hostElement;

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

async function mount(): Promise<void> {
  await app.init({
    width: 750,
    height: 1120,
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

  const mainPanel = await createEquipmentPanel('panel-main', 690, 1080);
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

  addText('9-slice 底框（原始比例示意）', 375, 390, 18);
  const subPanel = await createEquipmentPanel('panel-sub', 300, 118);
  subPanel.anchor.set(0.5);
  subPanel.position.set(205, 475);
  root.addChild(subPanel);
  const statCard = await createEquipmentPanel('card-stat', 270, 108);
  statCard.anchor.set(0.5);
  statCard.position.set(540, 475);
  root.addChild(statCard);
  addSprite(texture('slot-empty'), 125, 590, 86, 86);
  addSprite(texture('slot-selected'), 265, 590, 86, 86);
  addSprite(texture('slot-locked'), 405, 590, 86, 86);
  addSprite(texture('slot-equipped'), 545, 590, 86, 86);
  addText('子面板', 205, 548, 14);
  addText('詞條卡', 540, 548, 14);

  addText('操作按鈕四態（Normal／Hover／Active／Disabled）', 375, 670, 17);
  const actions = ['enhance', 'equip-all', 'unequip-all', 'manage'];
  const states = ['normal', 'hover', 'active', 'disabled'];
  const stateNames = ['一般', '懸停', '按下', '停用'];
  for (let row = 0; row < actions.length; row += 1) {
    addText(actions[row], 58, 716 + row * 70, 12);
    for (let col = 0; col < states.length; col += 1) {
      addSprite(texture(`${actions[row]}--${states[col]}`), 175 + col * 145, 716 + row * 70, 132, 40);
      if (row === 0) addText(stateNames[col], 175 + col * 145, 748, 11);
    }
  }

  addText('元素標記', 120, 1010, 15);
  const elements = ['fire', 'water', 'wind', 'thunder', 'light', 'dark'];
  for (let i = 0; i < elements.length; i += 1) {
    addSprite(texture(`element-${elements[i]}`), 220 + i * 78, 1010, 54, 54);
  }
  addText('星級徽章', 120, 1070, 15);
  for (let i = 1; i <= 5; i += 1) {
    addSprite(texture(`rarity-star-${i}`), 220 + (i - 1) * 90, 1070, 76, 34);
  }
  addSprite(texture('lock'), 650, 1070, 36, 36);
  addSprite(texture('unlock'), 700, 1070, 36, 36);

  const resize = (): void => {
    const scale = Math.min(host.clientWidth / 750, 1);
    root.scale.set(scale);
    root.position.set(Math.max(0, (host.clientWidth - 750 * scale) / 2), 0);
  };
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
