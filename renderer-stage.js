(function (global) {
  'use strict';

  const D = (global.DC = global.DC || {});
  const DESIGN_WIDTH = 480;
  const DESIGN_HEIGHT = 800;
  const MAX_PIXEL_RATIO = 2;

  function mount() {
    const app = document.getElementById('app');
    const host = document.getElementById('pixi-stage');
    const canvas = document.getElementById('pixi-canvas');
    if (!app || !host || !canvas) return null;

    const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
    if (!ctx) {
      host.dataset.renderer = 'unavailable';
      D.Report && D.Report.push && D.Report.push('Renderer canvas 2D context unavailable');
      return null;
    }

    const state = {
      backend: 'canvas-bootstrap',
      logicalWidth: DESIGN_WIDTH,
      logicalHeight: DESIGN_HEIGHT,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      pixelRatio: 1,
      width: 0,
      height: 0
    };

    function resize() {
      const rect = app.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      const scale = Math.min(width / DESIGN_WIDTH, height / DESIGN_HEIGHT);
      const pixelRatio = Math.min(MAX_PIXEL_RATIO, Math.max(1, global.devicePixelRatio || 1));
      const cssWidth = DESIGN_WIDTH * scale;
      const cssHeight = DESIGN_HEIGHT * scale;

      state.scale = scale;
      state.offsetX = (width - cssWidth) / 2;
      state.offsetY = (height - cssHeight) / 2;
      state.pixelRatio = pixelRatio;
      state.width = width;
      state.height = height;

      canvas.width = Math.max(1, Math.round(DESIGN_WIDTH * pixelRatio));
      canvas.height = Math.max(1, Math.round(DESIGN_HEIGHT * pixelRatio));
      canvas.style.width = cssWidth + 'px';
      canvas.style.height = cssHeight + 'px';
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      ctx.clearRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
      host.dataset.renderer = state.backend;
      host.dataset.scale = String(Math.round(scale * 10000) / 10000);
    }

    const api = {
      state,
      canvas,
      resize,
      clear() {
        ctx.clearRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
      },
      toScreen(point) {
        return {
          x: state.offsetX + point.x * state.scale,
          y: state.offsetY + point.y * state.scale
        };
      },
      toLogical(point) {
        return {
          x: (point.x - state.offsetX) / state.scale,
          y: (point.y - state.offsetY) / state.scale
        };
      }
    };

    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(resize);
      observer.observe(app);
      api.observer = observer;
    }
    global.addEventListener('resize', resize, { passive: true });
    resize();
    D.Renderer = api;
    return api;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
})(globalThis);
