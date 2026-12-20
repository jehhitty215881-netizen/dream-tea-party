import '../styles/engine-lab.css';
import { PixiApp } from '../renderer/PixiApp';

const host = document.querySelector<HTMLElement>('#engine-root');

if (!host) {
  throw new Error('PixiJS engine lab: missing #engine-root');
}

const game = new PixiApp();

game.mount(host).catch((error: unknown) => {
  console.error('PixiJS initialization failed:', error);
  host.innerHTML = '<p role="alert">PixiJS 初始化失敗，請查看 Console。</p>';
});

if (import.meta.hot) {
  import.meta.hot.dispose(() => game.destroy());
}
