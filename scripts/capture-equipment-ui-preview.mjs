import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], { stdio: 'inherit' });
let browser;
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch('http://127.0.0.1:4173/equipment-ui-lab.html');
      if (response.ok) { ready = true; break; }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  assert.ok(ready, 'Vite preview server did not become ready');
  await mkdir('artifacts/equipment-ui-preview', { recursive: true });
  browser = await chromium.launch({ headless: true });

  for (const target of [
    { name: 'desktop', viewport: { width: 1440, height: 1200 }, scale: 1 },
    { name: 'mobile', viewport: { width: 390, height: 844 }, scale: 2 },
  ]) {
    const page = await browser.newPage({ viewport: target.viewport, deviceScaleFactor: target.scale });
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.goto('http://127.0.0.1:4173/equipment-ui-lab.html', { waitUntil: 'networkidle' });
    await page.waitForSelector('#equipment-ui-root canvas', { timeout: 15000 });
    await page.waitForTimeout(500);
    const result = await page.evaluate(() => {
      const host = document.querySelector<HTMLElement>('#equipment-ui-root');
      const canvas = host?.querySelector('canvas');
      const hostRect = host?.getBoundingClientRect();
      const canvasRect = canvas?.getBoundingClientRect();
      return {
        canvas: Boolean(canvas),
        fallback: host?.textContent?.includes('素材載入失敗') ?? false,
        viewportWidth: window.innerWidth,
        hostWidth: hostRect?.width ?? 0,
        canvasWidth: canvasRect?.width ?? 0,
        canvasHeight: canvasRect?.height ?? 0,
        canvasRight: canvasRect?.right ?? 0,
        documentScrollWidth: document.documentElement.scrollWidth,
        designAspectRatio: canvasRect ? canvasRect.width / canvasRect.height : 0,
      };
    });
    assert.ok(result.canvas, `${target.name}: PixiJS canvas did not mount`);
    assert.equal(result.fallback, false, `${target.name}: fallback error rendered`);
    assert.ok(result.canvasWidth > 0 && result.canvasWidth <= target.viewport.width,
      `${target.name}: canvas exceeds viewport width (${result.canvasWidth}px)`);
    assert.ok(result.canvasRight <= target.viewport.width + 1,
      `${target.name}: canvas right edge exceeds viewport`);
    assert.ok(result.documentScrollWidth <= target.viewport.width,
      `${target.name}: document horizontal overflow detected`);
    assert.ok(Math.abs(result.designAspectRatio - (15 / 32)) < 0.01,
      `${target.name}: canvas aspect ratio changed (${result.designAspectRatio})`);
    assert.deepEqual(pageErrors, [], `${target.name}: browser runtime errors`);
    await page.screenshot({
      path: `artifacts/equipment-ui-preview/equipment-ui-${target.name}.png`,
      fullPage: true,
    });
    console.log(`PASS ${target.name} preview: ${JSON.stringify(result)}`);
    await page.close();
  }

  const fallbackPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const fallbackErrors = [];
  fallbackPage.on('pageerror', (error) => fallbackErrors.push(error.message));
  await fallbackPage.route('**/equipment-ui-atlas.json', (route) => route.abort());
  await fallbackPage.goto('http://127.0.0.1:4173/equipment-ui-lab.html', { waitUntil: 'networkidle' });
  await fallbackPage.waitForFunction(() =>
    document.querySelector('#equipment-ui-root')?.textContent?.includes('素材載入失敗') ?? false,
    { timeout: 15000 },
  );
  assert.deepEqual(fallbackErrors, [], 'Atlas failure fallback caused an uncaught browser runtime error');
  console.log('PASS atlas failure fallback');
  await fallbackPage.close();
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
