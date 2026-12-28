/*
 * 小柚记账 — 轻量图表（SVG 环形图 + CSS 柱状图），无第三方依赖
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmt(cents) {
    const abs = Math.abs(Math.round(cents));
    return Math.floor(abs / 100).toLocaleString('en-US') + '.' + String(abs % 100).padStart(2, '0');
  }

  function fmtCompact(cents) {
    const y = cents / 100;
    if (y >= 10000) return (Math.round(y / 100) / 100) + '万';
    return String(Math.round(y));
  }

  /**
   * 环形图
   * @param {{items: Array<{name:string,color:string,amountCents:number}>, totalCents?: number, centerLabel?: string}} opts
   */
  function donut(opts) {
    const items = (opts.items || []).filter(function (i) { return i.amountCents > 0; });
    const total = opts.totalCents != null ? opts.totalCents : items.reduce(function (s, i) { return s + i.amountCents; }, 0);
    const R = 72, STROKE = 28, C = 2 * Math.PI * R;
    let segs = '';
    if (total <= 0) {
      segs = '<circle cx="100" cy="100" r="' + R + '" fill="none" stroke="var(--ring-track)" stroke-width="' + STROKE + '"/>';
    } else {
      let offset = 0;
      items.forEach(function (it) {
        const len = Math.max(0.001, (it.amountCents / total) * C);
        segs += '<circle cx="100" cy="100" r="' + R + '" fill="none" stroke="' + esc(it.color) + '" stroke-width="' + STROKE + '"' +
          ' stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) + '"' +
          ' stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 100 100)">' +
          '<title>' + esc(it.name) + ' ¥' + fmt(it.amountCents) + '</title></circle>';
        offset += len;
      });
    }
    const totalText = '¥' + fmt(total);
    const fs = totalText.length > 11 ? 16 : totalText.length > 9 ? 19 : 23;
    const label = opts.centerLabel || '';
    return '<svg class="donut" viewBox="0 0 200 200" role="img" aria-label="' + esc(label + ' ' + totalText) + '">' +
      segs +
      '<text x="100" y="' + (label ? 98 : 106) + '" text-anchor="middle" class="donut-total" style="font-size:' + fs + 'px">' + esc(totalText) + '</text>' +
      (label ? '<text x="100" y="120" text-anchor="middle" class="donut-label">' + esc(label) + '</text>' : '') +
      '</svg>';
  }

  /**
   * 柱状图
   * @param {{items: Array<{label:string,amountCents:number}>, color: string, highlightIndex?: number}} opts
   */
  function bars(opts) {
    const items = opts.items || [];
    let max = 1;
    items.forEach(function (i) { if (i.amountCents > max) max = i.amountCents; });
    const cols = items.map(function (it, idx) {
      const pct = it.amountCents > 0 ? Math.max(4, Math.round((it.amountCents / max) * 100)) : 0;
      const hl = idx === opts.highlightIndex;
      const val = it.amountCents > 0 ? fmtCompact(it.amountCents) : '';
      return '<div class="bar-col' + (hl ? ' hl' : '') + '" title="' + esc(it.label) + ' ¥' + fmt(it.amountCents) + '">' +
        '<div class="bar-val">' + esc(val) + '</div>' +
        '<div class="bar-track"><div class="bar-fill" style="height:' + pct + '%;background:' + esc(opts.color) + ';opacity:' + (hl ? 1 : 0.35) + '"></div></div>' +
        '<div class="bar-label">' + esc(it.label) + '</div>' +
        '</div>';
    }).join('');
    return '<div class="bars">' + cols + '</div>';
  }

  global.Charts = { donut: donut, bars: bars };
})(typeof window !== 'undefined' ? window : globalThis);
