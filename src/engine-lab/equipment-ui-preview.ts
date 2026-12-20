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
  const scale = Math.min(
    host.clientWidth / DESIGN_WIDTH,
    host.clientHeight / DESIGN_HEIGHT,
    1,
  );
  root.scale.set(scale);
  root.position.set(
    (host.clientWidth - DESIGN_WIDTH * scale) / 2,
    (host.clientHeight - DESIGN_HEIGHT * scale) / 2,
  );
  app.renderer.resize(host.clientWidth, host.clientHeight);
  app.canvas.style.width = '100%';
  app.canvas.style.height = '100%';
  app.canvas.dataset.designScaleX = String(root.scale.x);
  app.canvas.dataset.designScaleY = String(root.scale.y);
  app.canvas.dataset.designWidth = String(DESIGN_WIDTH);
  app.canvas.dataset.designHeight = String(DESIGN_HEIGHT);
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
    const y = 220 + Math.floor(i / 3) * 145;
    addSprite(texture('slot-equipped'), x, y, 104, 104);
    addSprite(texture(`slot-${slotKeys[i]}`), x, y - 2, 66, 66);
    addText(slotNames[i], x, y + 66, 15);
  }

  addText('七種 NineSliceSprite｜橫向與直向尺寸測試', 375, 425, 18);
  addText('寬版 250 × 100', 300, 452, 11);
  addText('高版 100 × 160', 570, 452, 11);
  const nineSliceKeys = Object.keys(EQUIPMENT_NINE_SLICE) as Array<keyof typeof EQUIPMENT_NINE_SLICE>;
  for (let i = 0; i < nineSliceKeys.length; i += 1) {
    const key = nineSliceKeys[i];
    const y = 490 + i * 165;
    addText(key, 92, y, 12);
    const wide = await createEquipmentPanel(key, 250, 100);
    wide.anchor.set(0.5);
    wide.position.set(300, y);
    root.addChild(wide);
    const tall = await createEquipmentPanel(key, 100, 160);
    tall.anchor.set(0.5);
    tall.position.set(570, y);
    root.addChild(tall);
  }

  addText('操作按鈕四態｜圖片與動態文字標籤', 375, 1680, 18);
  const actions = ['enhance', 'equip-all', 'unequip-all', 'manage'];
  const states = ['normal', 'hover', 'active', 'disabled'];
  const stateNames = ['一般', '懸停', '按下', '停用'];
  const actionNames = ['強化', '一鍵裝備', '一鍵卸下', '管理'];
  const buttonX = [205, 345, 485, 625];
  for (let col = 0; col < states.length; col += 1) {
    addText(stateNames[col], buttonX[col], 1715, 12);
  }
  for (let row = 0; row < actions.length; row += 1) {
    const y = 1760 + row * 48;
    addText(actionNames[row], 78, y, 13);
    for (let col = 0; col < states.length; col += 1) {
      addSprite(texture(`${actions[row]}--${states[col]}`), buttonX[col], y, 122, 38);
      addText(actionNames[row], buttonX[col], y, 11);
    }
  }

  addText('元素分類', 120, 1970, 15);
  const elements = ['fire', 'water', 'wind', 'thunder', 'light', 'dark'];
  const elementNames = ['火', '水', '風', '雷', '光', '暗'];
  for (let i = 0; i < elements.length; i += 1) {
    addSprite(texture(`element-${elements[i]}`), 220 + i * 78, 1990, 54, 54);
    addText(elementNames[i], 220 + i * 78, 2032, 11);
  }
  addText('星級徽章', 120, 2090, 15);
  for (let i = 1; i <= 5; i += 1) {
    addSprite(texture(`rarity-star-${i}`), 220 + (i - 1) * 90, 2090, 76, 34);
  }
  addSprite(texture('lock'), 650, 2150, 36, 36);
  addSprite(texture('unlock'), 700, 2150, 36, 36);

  // Guard every sample rectangle against viewport escape and accidental collisions.
  const sampleRects = nineSliceKeys.flatMap((_, i) => {
    const y = 490 + i * 165;
    return [
      { name: `${nineSliceKeys[i]} wide`, x: 175, y: y - 50, width: 250, height: 100 },
      { name: `${nineSliceKeys[i]} tall`, x: 520, y: y - 80, width: 100, height: 160 },
    ];
  });
  for (const rect of sampleRects) {
    if (rect.x < 0 || rect.y < 0 || rect.x + rect.width > DESIGN_WIDTH || rect.y + rect.height > DESIGN_HEIGHT) {
      throw new Error(`9-slice sample outside design canvas: ${rect.name}`);
    }
  }
  for (let i = 0; i < sampleRects.length; i += 1) {
    for (let j = i + 1; j < sampleRects.length; j += 1) {
      const a = sampleRects[i];
      const b = sampleRects[j];
      const overlaps = a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
      if (overlaps) throw new Error(`9-slice sample collision: ${a.name} / ${b.name}`);
    }
  }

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
