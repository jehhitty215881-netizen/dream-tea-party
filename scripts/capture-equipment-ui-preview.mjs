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
    await page.waitForTimeout(800);
    const result = await page.evaluate(() => ({
      canvas: Boolean(document.querySelector('#equipment-ui-root canvas')),
      fallback: document.querySelector('#equipment-ui-root')?.textContent?.includes('素材載入失敗') ?? false,
      hostWidth: document.querySelector('#equipment-ui-root')?.clientWidth ?? 0,
      hostScrollWidth: document.querySelector('#equipment-ui-root')?.scrollWidth ?? 0,
      canvasWidth: document.querySelector('#equipment-ui-root canvas')?.clientWidth ?? 0,
      canvasHeight: document.querySelector('#equipment-ui-root canvas')?.clientHeight ?? 0,
    }));
    assert.ok(result.canvas, `${target.name}: PixiJS canvas did not mount`);
    assert.equal(result.fallback, false, `${target.name}: fallback error rendered`);
    assert.ok(result.canvasWidth <= target.viewport.width, `${target.name}: canvas exceeds viewport width`);
    assert.ok(result.hostScrollWidth <= result.hostWidth, `${target.name}: horizontal overflow detected`);
    assert.deepEqual(pageErrors, [], `${target.name}: browser runtime errors`);
    await page.screenshot({
      path: `artifacts/equipment-ui-preview/equipment-ui-${target.name}.png`,
      fullPage: true,
    });
    console.log(`PASS ${target.name} preview: ${JSON.stringify(result)}`);
    await page.close();
  }
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
