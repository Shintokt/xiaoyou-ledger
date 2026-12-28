/*
 * 狸小财 — 界面与交互
 * 纯原生 JS，无构建、无依赖。所有数据读写都通过 LedgerStore。
 */
(function () {
  'use strict';

  const Store = window.LedgerStore;
  const Charts = window.Charts;
  const APP_VERSION = '1.2.0';

  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // ---------- 小工具 ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(cents) {
    const neg = cents < 0;
    const abs = Math.abs(Math.round(cents));
    const intPart = Math.floor(abs / 100).toLocaleString('en-US');
    const dec = String(abs % 100).padStart(2, '0');
    return (neg ? '-' : '') + intPart + '.' + dec;
  }
  function hexA(hex, alpha) {
    const m = /^#([0-9a-fA-F]{6})$/.exec(String(hex || ''));
    if (!m) return 'rgba(144,164,174,' + alpha + ')';
    const n = parseInt(m[1], 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
  }
  function parseAmountCents(str) {
    if (str == null || str === '') return 0;
    const num = Number(str);
    if (!isFinite(num) || num <= 0) return 0;
    return Math.round(num * 100);
  }
  function centsToInput(cents) {
    return String(cents / 100);
  }
  function parseDate(dateStr) {
    const p = dateStr.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }
  const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  function monthLabel(month) {
    const p = month.split('-').map(Number);
    return p[0] + '年' + p[1] + '月';
  }
  function dateLabel(dateStr) {
    const d = parseDate(dateStr);
    const p = dateStr.split('-').map(Number);
    const base = (p[0] !== new Date().getFullYear() ? p[0] + '年' : '') + p[1] + '月' + p[2] + '日';
    const today = Store.todayStr();
    const yest = Store.todayStr(new Date(Date.now() - 86400000));
    const tag = dateStr === today ? '今天' : dateStr === yest ? '昨天' : WEEK[d.getDay()];
    return base + ' · ' + tag;
  }
  function formatDateTime(ts) {
    const d = new Date(ts);
    const p2 = function (n) { return n < 10 ? '0' + n : '' + n; };
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
  }
  function vibrate(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ignore */ }
  }
  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  // ---------- 图标 ----------
  const ICONS = {
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h12M8 12h12M8 18h8"/><circle cx="4" cy="6" r="1.1" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1.1" fill="currentColor" stroke="none"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    backspace: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-5-7z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/></svg>'
  };
  const LEDGER_ICONS = ['🏠', '✈️', '👨‍👩‍👧', '🐱', '🔨', '🎓', '👥', '💪', '🚗', '👶', '🧾', '👜', '💰', '🍜', '🎮', '📚', '🏥', '🎁', '📒', '🌱'];

  // ---------- 界面状态 ----------
  const ui = {
    tab: 'detail',
    detailMonth: Store.currentMonth(),
    detailFilter: 'all',
    detailQ: '',
    statsMonth: Store.currentMonth(),
    statsType: 'expense',
    statsView: 'overview',   // 'overview' 图表概览 | 'calendar' 日历账单
    statsCalDay: null,       // 日历视图中选中的"日"（1-31）
    record: null,     // 记一笔 / 编辑时的草稿
    sub: null,        // 全屏子页面 { name: 'record' | 'budget' | 'categories' | 'trash', ... }
    sheet: null,      // 底部弹层 / 对话框
    confirmResolve: null
  };

  // ---------- 主题 / 导航 / 顶层渲染 ----------
  function applyTheme() {
    const theme = Store.getSettings().theme || 'auto';
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      const dark = theme === 'dark' || (theme === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
      meta.setAttribute('content', dark ? '#0F1419' : '#2FA36B');
    }
  }

  function renderNav() {
    const tabs = [
      { id: 'detail', label: '明细', icon: ICONS.list },
      { id: 'stats', label: '统计', icon: ICONS.chart },
      { id: '__add', label: '记账', add: true },
      { id: 'ledgers', label: '账本', icon: ICONS.book },
      { id: 'me', label: '我的', icon: ICONS.user }
    ];
    $('#tabbar').innerHTML = tabs.map(function (t) {
      if (t.add) {
        return '<button class="tab-item tab-add" data-action="open-record" aria-label="记一笔"><span class="add-circle">' + ICONS.plus + '</span><span>记账</span></button>';
      }
      return '<button class="tab-item' + (ui.tab === t.id ? ' active' : '') + '" data-action="nav" data-tab="' + t.id + '">' + t.icon + '<span>' + t.label + '</span></button>';
    }).join('');
  }

  function renderView() {
    const v = $('#view');
    if (ui.tab === 'detail') v.innerHTML = viewDetail();
    else if (ui.tab === 'stats') v.innerHTML = viewStats();
    else if (ui.tab === 'ledgers') v.innerHTML = viewLedgers();
    else v.innerHTML = viewMe();
  }

  function renderAll() {
    applyTheme();
    renderNav();
    renderView();
  }

  function currentLedger() { return Store.getCurrentLedger(); }

  // ---------- 视图：明细 ----------
  function viewDetail() {
    const ledger = currentLedger();
    const month = ui.detailMonth;
    const summary = Store.getMonthSummary(ledger.id, month);
    const budget = Store.getBudget(ledger.id);
    const isCurMonth = month >= Store.currentMonth();
    let budgetHtml = '';
    if (budget.totalCents > 0) {
      const used = summary.expenseCents;
      const pct = Math.min(100, Math.round((used / budget.totalCents) * 100));
      const over = used > budget.totalCents;
      const left = budget.totalCents - used;
      budgetHtml = '<button class="budget-box" data-action="open-sub" data-sub="budget">' +
        '<span class="budget-line"><span>' + monthLabel(month) + '预算 ¥' + fmt(budget.totalCents) + '</span><span>' + (over ? '超支 ¥' + fmt(-left) : '剩余 ¥' + fmt(left)) + '</span></span>' +
        '<span class="budget-track"><span class="budget-fill' + (over ? ' over' : '') + '" style="width:' + pct + '%"></span></span>' +
        '</button>';
    } else {
      budgetHtml = '<button class="budget-empty" data-action="open-sub" data-sub="budget">＋ 设置每月预算，帮你控制花销</button>';
    }
    return '' +
      '<header class="topbar">' +
        '<button class="ledger-pill" data-action="pick-ledger" aria-label="切换账本">' +
          '<span class="lp-icon">' + esc(ledger.icon) + '</span><span class="lp-name">' + esc(ledger.name) + '</span>' + ICONS.down +
        '</button>' +
        '<button class="round-btn" data-action="open-sub" data-sub="budget" aria-label="预算设置">' + ICONS.target + '</button>' +
      '</header>' +
      '<section class="summary-card">' +
        '<div class="summary-top">' +
          '<div class="month-nav on-card">' +
            '<button data-action="detail-prev" aria-label="上个月">' + ICONS.left + '</button>' +
            '<button class="month-label" data-action="detail-this-month">' + monthLabel(month) + (isCurMonth ? '' : ' · 回本月') + '</button>' +
            '<button data-action="detail-next" aria-label="下个月"' + (isCurMonth ? ' disabled' : '') + '>' + ICONS.right + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="summary-main">' +
          '<div class="s-label">支出（元）</div>' +
          '<div class="s-amount">' + fmt(summary.expenseCents) + '</div>' +
        '</div>' +
        '<div class="summary-sub">' +
          '<div><span>收入</span><b>' + fmt(summary.incomeCents) + '</b></div>' +
          '<div><span>结余</span><b>' + fmt(summary.balanceCents) + '</b></div>' +
          '<div><span>笔数</span><b>' + summary.count + '</b></div>' +
        '</div>' +
        budgetHtml +
      '</section>' +
      '<div class="filter-row">' +
        '<div class="search-box">' + ICONS.search + '<input id="search-input" type="search" placeholder="搜索备注 / 分类 / 金额" value="' + esc(ui.detailQ) + '" autocomplete="off" enterkeyhint="search"></div>' +
        '<div class="seg seg-filter" role="tablist">' +
          [['all', '全部'], ['expense', '支出'], ['income', '收入']].map(function (it) {
            return '<button class="' + (ui.detailFilter === it[0] ? 'active' : '') + '" data-action="detail-filter" data-filter="' + it[0] + '">' + it[1] + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div id="detail-list">' + detailListHtml(ledger.id, month) + '</div>';
  }

  function detailListHtml(ledgerId, month) {
    const q = ui.detailQ.trim();
    const filter = ui.detailFilter;
    const recs = Store.getRecords(ledgerId, { month: month, type: filter === 'all' ? undefined : filter, q: q });
    const st = Store.getState();
    const catMap = {};
    st.categories.forEach(function (c) { catMap[c.id] = c; });
    if (!recs.length) {
      if (q) return '<div class="empty"><div class="empty-ico">🔍</div><p>没有找到匹配「' + esc(q) + '」的账单</p></div>';
      return '<div class="empty"><img class="empty-logo" src="./icons/icon-192.png" alt="狸小财"><p>' + monthLabel(month) + '还没有记账</p><button class="btn primary" data-action="open-record">记一笔</button></div>';
    }
    const groups = [];
    let cur = null;
    let resultExpense = 0, resultIncome = 0;
    recs.forEach(function (r) {
      if (!cur || cur.date !== r.date) { cur = { date: r.date, items: [], expenseCents: 0, incomeCents: 0 }; groups.push(cur); }
      cur.items.push(r);
      if (r.type === 'expense') { cur.expenseCents += r.amountCents; resultExpense += r.amountCents; }
      else { cur.incomeCents += r.amountCents; resultIncome += r.amountCents; }
    });
    let html = '';
    if (q || filter !== 'all') {
      html += '<div class="result-line">共 ' + recs.length + ' 笔 · 支出 ¥' + fmt(resultExpense) + ' · 收入 ¥' + fmt(resultIncome) + '</div>';
    }
    html += groups.map(function (g) {
      const parts = [];
      if (g.expenseCents) parts.push('支 ¥' + fmt(g.expenseCents));
      if (g.incomeCents) parts.push('收 ¥' + fmt(g.incomeCents));
      return '<section class="day-group">' +
        '<div class="day-head"><span class="day-date">' + dateLabel(g.date) + '</span><span class="day-sum">' + parts.join(' · ') + '</span></div>' +
        '<div class="day-card">' +
        g.items.map(function (r) {
          const c = catMap[r.categoryId] || { name: '其他', icon: '📦', color: '#90A4AE' };
          return '<button class="rec-row" data-action="open-record-detail" data-id="' + esc(r.id) + '">' +
            '<span class="cat-ico-sm" style="background:' + hexA(c.color, 0.18) + '">' + esc(c.icon) + '</span>' +
            '<span class="rec-main"><span class="rec-title">' + esc(c.name) + '</span>' + (r.note ? '<span class="rec-note">' + esc(r.note) + '</span>' : '') + '</span>' +
            '<span class="rec-amt ' + r.type + '">' + (r.type === 'expense' ? '-' : '+') + fmt(r.amountCents) + '</span>' +
            '</button>';
        }).join('') +
        '</div></section>';
    }).join('');
    return html;
  }

  function renderDetailList() {
    const el = $('#detail-list');
    if (el) el.innerHTML = detailListHtml(currentLedger().id, ui.detailMonth);
  }

  // ---------- 视图：统计 ----------
  function viewStats() {
    const ledger = currentLedger();
    const month = ui.statsMonth;
    const type = ui.statsType;
    const isCurMonth = month >= Store.currentMonth();
    const sum = Store.getMonthSummary(ledger.id, month);
    const total = type === 'expense' ? sum.expenseCents : sum.incomeCents;
    const typeLabel = type === 'expense' ? '支出' : '收入';
    const effDays = month === Store.currentMonth() ? new Date().getDate() : Store.daysInMonth(month);
    const dailyAvg = Math.round(total / Math.max(1, effDays));
    const recs = Store.getRecords(ledger.id, { month: month, type: type });
    const stats = Store.getCategoryStats(ledger.id, month, type);
    const trend = Store.getTrend(ledger.id, month, 6, type);
    const colorVar = type === 'expense' ? 'var(--expense)' : 'var(--income)';
    const trendColor = type === 'expense' ? '#F25C4A' : '#18A06B';
    const maxItem = stats.items[0] || null;

    const legend = stats.items.length > 1
      ? '<div class="donut-legend">' + stats.items.slice(0, 4).map(function (i) {
          return '<span><i style="background:' + esc(i.color) + '"></i>' + esc(i.name) + ' ' + i.pct.toFixed(0) + '%</span>';
        }).join('') + (stats.items.length > 4 ? '<span class="more">等 ' + stats.items.length + ' 类</span>' : '') + '</div>'
      : '';

    const rankHtml = stats.items.length
      ? '<div class="rank-list">' + stats.items.map(function (it, idx) {
          const pctText = it.pct >= 10 || it.pct === 0 ? Math.round(it.pct) + '%' : it.pct.toFixed(1) + '%';
          return '<div class="rank-row">' +
            '<span class="rank-no' + (idx < 3 ? ' top' : '') + '">' + (idx + 1) + '</span>' +
            '<span class="cat-ico-sm" style="background:' + hexA(it.color, 0.18) + '">' + esc(it.icon) + '</span>' +
            '<div class="rank-main">' +
              '<div class="rank-top"><span class="rank-name">' + esc(it.name) + ' <em>' + it.count + '笔</em></span><span class="rank-amt">¥' + fmt(it.amountCents) + '</span></div>' +
              '<div class="rank-bar"><div class="rank-fill" style="width:' + (maxItem ? Math.max(2, (it.amountCents / maxItem.amountCents) * 100) : 0) + '%;background:' + esc(it.color) + '"></div></div>' +
            '</div>' +
            '<span class="rank-pct">' + pctText + '</span>' +
            '</div>';
        }).join('') + '</div>'
      : '<div class="empty small"><p>本月还没有' + typeLabel + '记录</p></div>';

    let maxIdx = 0;
    trend.forEach(function (t, i) { if (t.amountCents > trend[maxIdx].amountCents) maxIdx = i; });
    const trendNote = trend[maxIdx] && trend[maxIdx].amountCents > 0
      ? '最高的月份：' + Number(trend[maxIdx].month.slice(5)) + '月 ¥' + fmt(trend[maxIdx].amountCents)
      : '暂无数据';

    const header = '<header class="topbar">' +
        '<h1 class="page-title">统计</h1>' +
        '<div class="month-nav pill">' +
          '<button data-action="stats-prev" aria-label="上个月">' + ICONS.left + '</button>' +
          '<span class="month-label">' + monthLabel(month) + '</span>' +
          '<button data-action="stats-next" aria-label="下个月"' + (isCurMonth ? ' disabled' : '') + '>' + ICONS.right + '</button>' +
        '</div>' +
      '</header>';
    const view = ui.statsView === 'calendar' ? 'calendar' : 'overview';
    const controls = '<div class="stats-controls">' +
        '<div class="stats-tabs" role="tablist">' +
          '<button class="' + (view === 'overview' ? 'active' : '') + '" data-action="stats-view" data-view="overview" role="tab" aria-selected="' + (view === 'overview') + '">图表概览</button>' +
          '<button class="' + (view === 'calendar' ? 'active' : '') + '" data-action="stats-view" data-view="calendar" role="tab" aria-selected="' + (view === 'calendar') + '">日历账单</button>' +
        '</div>' +
        '<div class="seg seg-type compact">' +
          '<button class="' + (type === 'expense' ? 'active' : '') + '" data-action="stats-type" data-type="expense">支出</button>' +
          '<button class="' + (type === 'income' ? 'active' : '') + '" data-action="stats-type" data-type="income">收入</button>' +
        '</div>' +
      '</div>';

    if (view === 'calendar') {
      return header + controls + statsCalendarHtml(ledger.id, month, type);
    }

    return header + controls +
      '<section class="card stat-overview">' +
        '<div class="so-main"><div class="so-label">' + monthLabel(month) + typeLabel + '</div><div class="so-num" style="color:' + colorVar + '">¥' + fmt(total) + '</div></div>' +
        '<div class="so-grid">' +
          '<div><span>日均' + typeLabel + '</span><b>¥' + fmt(dailyAvg) + '</b></div>' +
          '<div><span>笔数</span><b>' + recs.length + ' 笔</b></div>' +
        '</div>' +
      '</section>' +
      '<section class="card">' +
        '<h3 class="card-title">分类占比</h3>' +
        Charts.donut({ items: stats.items, totalCents: total, centerLabel: '总' + typeLabel }) +
        legend +
      '</section>' +
      '<section class="card">' +
        '<h3 class="card-title">' + typeLabel + '排行</h3>' +
        rankHtml +
      '</section>' +
      '<section class="card">' +
        '<h3 class="card-title">近 6 个月' + typeLabel + '趋势</h3>' +
        Charts.bars({
          items: trend.map(function (t) { return { label: Number(t.month.slice(5)) + '月', amountCents: t.amountCents }; }),
          color: trendColor,
          highlightIndex: trend.length - 1
        }) +
        '<p class="trend-note">' + trendNote + '</p>' +
      '</section>';
  }

  // ---------- 统计：日历账单 ----------
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function fmtCalAmount(cents) {
    const yuan = cents / 100;
    if (yuan >= 10000) return String(Math.round(yuan / 100) / 100) + '万';
    if (Math.round(yuan) === yuan) return String(yuan);
    return String(Math.round(yuan * 10) / 10);
  }

  function resolveCalDay(ledgerId, month, day) {
    const daysCount = Store.daysInMonth(month);
    if (day && day >= 1 && day <= daysCount) return day;
    if (month === Store.currentMonth()) return Number(Store.todayStr().slice(8, 10));
    // 其他月份：默认选中最近有账单的一天，没有则 1 号
    const recs = Store.getRecords(ledgerId, { month: month });
    if (recs.length) return Number(recs[0].date.slice(8, 10));
    return 1;
  }

  function statsCalendarHtml(ledgerId, month, type) {
    const typeLabel = type === 'expense' ? '支出' : '收入';
    const daysCount = Store.daysInMonth(month);
    const totals = Store.getDailyTotals(ledgerId, month, type);
    const first = parseDate(month + '-01');
    const offset = (first.getDay() + 6) % 7; // 周一作为一周的第一天
    const todayStr = Store.todayStr();
    const selDay = resolveCalDay(ledgerId, month, ui.statsCalDay);
    const cells = [];
    for (let i = 0; i < offset; i++) cells.push('<span class="cal-cell blank" aria-hidden="true"></span>');
    let monthTotal = 0, activeDays = 0;
    for (let d = 1; d <= daysCount; d++) {
      const dateStr = month + '-' + pad2(d);
      const isFuture = dateStr > todayStr;
      const isToday = dateStr === todayStr;
      const isSel = d === selDay;
      const amt = totals[d] || 0;
      if (amt > 0) { monthTotal += amt; activeDays++; }
      cells.push('<button class="cal-cell' + (isSel ? ' selected' : '') + (isToday ? ' today' : '') + (isFuture ? ' future' : '') + (amt > 0 ? ' has-data' : '') + '" data-action="stats-cal-day" data-day="' + d + '"' + (isFuture ? ' disabled' : '') +
        (amt > 0 ? ' title="' + esc(dateLabel(dateStr) + ' ' + typeLabel + ' ¥' + fmt(amt)) + '"' : '') + ' aria-label="' + esc(dateLabel(dateStr) + (amt > 0 ? ' ' + typeLabel + ' ' + fmt(amt) + ' 元' : ' 无' + typeLabel)) + '">' +
        '<span class="cal-num">' + d + '</span>' +
        '<span class="cal-amt">' + (amt > 0 ? fmtCalAmount(amt) : '') + '</span>' +
        '</button>');
    }
    const calCard = '<section class="card cal-card">' +
      '<div class="cal-week"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>' +
      '<div class="cal-grid">' + cells.join('') + '</div>' +
      '<div class="cal-foot"><span>' + monthLabel(month) + ' · ' + activeDays + ' 天有' + typeLabel + '</span><span>合计 ¥' + fmt(monthTotal) + '</span></div>' +
      '</section>';
    return calCard + statsCalDayHtml(ledgerId, month, type, selDay);
  }

  function statsCalDayHtml(ledgerId, month, type, day) {
    const typeLabel = type === 'expense' ? '支出' : '收入';
    const dateStr = month + '-' + pad2(day);
    const all = Store.getRecords(ledgerId, { month: month, type: type });
    const recs = all.filter(function (r) { return r.date === dateStr; });
    const st = Store.getState();
    const catMap = {};
    st.categories.forEach(function (c) { catMap[c.id] = c; });
    let total = 0;
    recs.forEach(function (r) { total += r.amountCents; });
    let body;
    if (recs.length) {
      body = '<div class="cal-day-list">' + recs.map(function (r) {
        const c = catMap[r.categoryId] || { name: '其他', icon: '📦', color: '#90A4AE' };
        return '<button class="rec-row cal-rec" data-action="open-record-detail" data-id="' + esc(r.id) + '">' +
          '<span class="cat-ico-sm" style="background:' + hexA(c.color, 0.18) + '">' + esc(c.icon) + '</span>' +
          '<span class="rec-main"><span class="rec-title">' + esc(c.name) + '</span>' + (r.note ? '<span class="rec-note">' + esc(r.note) + '</span>' : '') + '</span>' +
          '<span class="rec-amt ' + r.type + '">' + (r.type === 'expense' ? '-' : '+') + fmt(r.amountCents) + '</span>' +
          '</button>';
      }).join('') + '</div>';
    } else {
      body = '<div class="empty small cal-empty"><p>这天没有' + typeLabel + '记录</p></div>';
    }
    const sign = recs.length ? (type === 'expense' ? '-' : '+') : '';
    const totalCls = recs.length ? ' ' + type : '';
    return '<section class="card cal-day-card">' +
      '<div class="cal-day-head">' +
        '<div><div class="cal-day-date">' + dateLabel(dateStr) + '</div><div class="cal-day-sub">' + typeLabel + ' ' + recs.length + ' 笔</div></div>' +
        '<div class="cal-day-total' + totalCls + '">' + sign + '¥' + fmt(total) + '</div>' +
      '</div>' + body +
      '</section>';
  }

  // ---------- 视图：账本 ----------
  function viewLedgers() {
    const st = Store.getState();
    const cur = Store.currentMonth();
    const cards = st.ledgers.map(function (l) {
      const s = Store.getMonthSummary(l.id, cur);
      const isCur = l.id === st.currentLedgerId;
      const totalCount = Store.getRecords(l.id).length;
      return '<div class="ledger-card' + (isCur ? ' current' : '') + '" data-action="switch-ledger" data-id="' + esc(l.id) + '" role="button" tabindex="0">' +
        '<span class="ledger-ico">' + esc(l.icon) + '</span>' +
        '<div class="ledger-main">' +
          '<div class="ledger-name">' + esc(l.name) + (isCur ? '<span class="badge">当前</span>' : '') + '</div>' +
          '<div class="ledger-sub">本月支出 ¥' + fmt(s.expenseCents) + ' · 共 ' + totalCount + ' 笔</div>' +
        '</div>' +
        '<div class="ledger-actions">' +
          '<button class="icon-btn-sm" data-action="edit-ledger" data-id="' + esc(l.id) + '" aria-label="编辑账本">' + ICONS.edit + '</button>' +
          '<button class="icon-btn-sm" data-action="delete-ledger" data-id="' + esc(l.id) + '" aria-label="删除账本">' + ICONS.trash + '</button>' +
        '</div>' +
      '</div>';
    }).join('');
    return '' +
      '<header class="topbar">' +
        '<h1 class="page-title">账本</h1>' +
        '<button class="btn primary sm" data-action="add-ledger">＋ 新建账本</button>' +
      '</header>' +
      '<p class="hint">点一下账本即可切换，各账本的账单、预算互相独立。常用场景：旅行、家庭、装修、AA……</p>' +
      '<div class="ledger-list">' + cards + '</div>';
  }

  // ---------- 视图：我的 ----------
  function menuItem(kind, key, icon, title, subText) {
    const attr = kind === 'sheet'
      ? 'data-action="open-sheet" data-sheet="' + key + '"'
      : 'data-action="open-sub" data-sub="' + key + '"';
    return '<button class="menu-item" ' + attr + '>' +
      '<span class="menu-ico">' + icon + '</span>' +
      '<span class="menu-main"><span class="menu-name">' + title + '</span></span>' +
      '<span class="menu-sub">' + esc(subText) + '</span>' + ICONS.right +
      '</button>';
  }

  function viewMe() {
    const ledger = currentLedger();
    const overall = Store.getOverallStats(ledger.id);
    const st = Store.getState();
    const trashCount = st.trash.length;
    const catCount = { expense: 0, income: 0 };
    st.categories.forEach(function (c) { catCount[c.type]++; });
    const budget = Store.getBudget(ledger.id);
    const theme = Store.getSettings().theme || 'auto';
    const themeLabel = { auto: '跟随系统', light: '浅色', dark: '深色' }[theme];
    return '' +
      '<header class="topbar"><h1 class="page-title">我的</h1></header>' +
      '<section class="profile-card">' +
        '<div class="profile-top">' +
          '<img class="app-logo" src="./icons/icon-192.png" alt="狸小财">' +
          '<div><div class="profile-name">狸小财</div><div class="profile-sub">已使用 ' + overall.usedDays + ' 天 · 记账 ' + overall.bookkeepingDays + ' 天 · ' + overall.count + ' 笔</div></div>' +
        '</div>' +
        '<div class="profile-stats">' +
          '<div><span>累计支出</span><b>¥' + fmt(overall.totalExpenseCents) + '</b></div>' +
          '<div><span>累计收入</span><b>¥' + fmt(overall.totalIncomeCents) + '</b></div>' +
          '<div><span>当前账本</span><b>' + esc(ledger.icon + ' ' + ledger.name) + '</b></div>' +
        '</div>' +
      '</section>' +
      '<div class="menu-group">' +
        '<div class="menu-title">记账</div>' +
        '<div class="menu-card">' +
          menuItem('sub', 'budget', '🎯', '预算设置', budget.totalCents > 0 ? '总预算 ¥' + fmt(budget.totalCents) + '/月' : '未设置') +
          menuItem('sub', 'categories', '🏷️', '分类管理', catCount.expense + ' 个支出 · ' + catCount.income + ' 个收入') +
          menuItem('sub', 'trash', '🗑️', '回收站', trashCount ? trashCount + ' 条已删除' : '空') +
        '</div>' +
      '</div>' +
      '<div class="menu-group">' +
        '<div class="menu-title">数据与外观</div>' +
        '<div class="menu-card">' +
          menuItem('sheet', 'backup', '💾', '备份与导出', 'JSON 备份 / CSV 明细') +
          menuItem('sheet', 'theme', '🎨', '外观', themeLabel) +
        '</div>' +
      '</div>' +
      '<div class="menu-group">' +
        '<div class="menu-title">其他</div>' +
        '<div class="menu-card">' +
          menuItem('sheet', 'install', '📱', '安装到手机桌面', '像 App 一样使用') +
          menuItem('sheet', 'about', 'ℹ️', '关于狸小财', 'v' + APP_VERSION) +
        '</div>' +
      '</div>' +
      '<p class="foot-note">所有数据仅保存在这台设备的浏览器里，不会上传到任何服务器。建议定期导出 JSON 备份。</p>';
  }

  // ---------- 全屏子页面 ----------
  function renderSubpage() {
    const root = $('#subpage');
    if (!ui.sub) { root.hidden = true; root.innerHTML = ''; return; }
    root.hidden = false;
    if (ui.sub.name === 'record') root.innerHTML = subRecord();
    else if (ui.sub.name === 'budget') root.innerHTML = subBudget();
    else if (ui.sub.name === 'categories') root.innerHTML = subCategories();
    else if (ui.sub.name === 'trash') root.innerHTML = subTrash();
    root.scrollTop = 0;
  }

  function openSub(name) {
    if (name === 'budget') ui.sub = { name: 'budget' };
    else if (name === 'categories') ui.sub = { name: 'categories', type: 'expense' };
    else if (name === 'trash') ui.sub = { name: 'trash' };
    else return;
    renderSubpage();
  }

  function closeSub() {
    ui.sub = null;
    ui.record = null;
    renderSubpage();
  }

  // ---------- 记一笔 / 编辑 ----------
  function openRecordPage(opts) {
    opts = opts || {};
    const mode = opts.mode || 'add';
    if (mode === 'edit') {
      const rec = Store.getState().records.find(function (r) { return r.id === opts.id; });
      if (!rec) { toast('这笔账单已不存在'); return; }
      ui.record = {
        mode: 'edit', id: rec.id, ledgerId: rec.ledgerId, type: rec.type,
        amountStr: centsToInput(rec.amountCents), categoryId: rec.categoryId,
        note: rec.note || '', date: rec.date
      };
    } else {
      const type = 'expense';
      const cats = Store.getCategories(type);
      let catId = Store.getLastCategory(type);
      if (!catId || !cats.some(function (c) { return c.id === catId; })) catId = cats.length ? cats[0].id : null;
      ui.record = {
        mode: 'add', id: null, ledgerId: currentLedger().id, type: type,
        amountStr: '', categoryId: catId, note: '', date: Store.todayStr()
      };
    }
    ui.sub = { name: 'record' };
    renderSubpage();
  }

  function recCatsHtml(cats, r) {
    return cats.map(function (c) {
      const on = c.id === r.categoryId;
      return '<button class="cat-btn' + (on ? ' active' : '') + '" data-action="rec-cat" data-id="' + esc(c.id) + '">' +
        '<span class="cat-ico" style="background:' + hexA(c.color, on ? 1 : 0.16) + '">' + esc(c.icon) + '</span>' +
        '<span class="cat-name">' + esc(c.name) + '</span>' +
        '</button>';
    }).join('');
  }

  function subRecord() {
    const r = ui.record;
    const st = Store.getState();
    const ledger = st.ledgers.find(function (l) { return l.id === r.ledgerId; }) || currentLedger();
    const cats = Store.getCategories(r.type);
    const isEdit = r.mode === 'edit';
    return '<div class="page record-page">' +
      '<header class="rec-header">' +
        '<button class="round-btn ghost" data-action="rec-close" aria-label="关闭">' + ICONS.close + '</button>' +
        '<div class="seg rec-seg">' +
          '<button class="' + (r.type === 'expense' ? 'active' : '') + '" data-action="rec-type" data-type="expense">支出</button>' +
          '<button class="' + (r.type === 'income' ? 'active' : '') + '" data-action="rec-type" data-type="income">收入</button>' +
        '</div>' +
        '<button class="ledger-pill sm" id="rec-ledger-pill" data-action="rec-pick-ledger" aria-label="选择账本">' + esc(ledger.icon) + ' ' + esc(ledger.name) + '</button>' +
      '</header>' +
      '<div class="rec-cats" id="rec-cats">' + recCatsHtml(cats, r) + '</div>' +
      '<div class="rec-panel">' +
        '<div class="rec-top">' +
          '<div class="rec-amount"><span class="cur">¥</span><span id="rec-amount">' + esc(r.amountStr || '0') + '</span></div>' +
          '<label class="rec-date"><input type="date" id="rec-date" value="' + esc(r.date) + '" max="' + Store.todayStr() + '" aria-label="日期"></label>' +
        '</div>' +
        '<input class="rec-note-input" id="rec-note" type="text" maxlength="60" placeholder="点这里写备注…" value="' + esc(r.note || '') + '" autocomplete="off">' +
        '<div class="keypad">' +
          '<div class="keys">' +
            [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) {
              return '<button class="key" data-action="rec-key" data-key="' + n + '">' + n + '</button>';
            }).join('') +
            '<button class="key" data-action="rec-key" data-key=".">.</button>' +
            '<button class="key" data-action="rec-key" data-key="0">0</button>' +
            '<button class="key key-del" data-action="rec-key" data-key="del" aria-label="退格">' + ICONS.backspace + '</button>' +
          '</div>' +
          '<div class="key-actions">' +
            '<button class="key-act" data-action="rec-save-more">' + (isEdit ? '保存并再记' : '再记一笔') + '</button>' +
            '<button class="key-act primary" data-action="rec-save">' + (isEdit ? '保存修改' : '保存') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function updateRecAmountDisplay() {
    const el = $('#rec-amount');
    if (el && ui.record) el.textContent = ui.record.amountStr || '0';
  }

  function pressKey(k) {
    const r = ui.record;
    if (!r) return;
    if (k === 'del') {
      r.amountStr = r.amountStr.slice(0, -1);
    } else if (k === '.') {
      if (r.amountStr.indexOf('.') >= 0) return;
      r.amountStr = (r.amountStr === '' ? '0' : r.amountStr) + '.';
    } else if (/^[0-9]$/.test(k)) {
      const parts = r.amountStr.split('.');
      if (parts.length > 1) {
        if (parts[1].length >= 2) return;
        r.amountStr += k;
      } else {
        if (parts[0] === '0') r.amountStr = k;
        else if (parts[0].length >= 7) return;
        else r.amountStr += k;
      }
    } else {
      return;
    }
    updateRecAmountDisplay();
  }

  function setRecordType(type) {
    const r = ui.record;
    if (!r || r.type === type) return;
    r.type = type === 'income' ? 'income' : 'expense';
    const cats = Store.getCategories(r.type);
    let catId = Store.getLastCategory(r.type);
    if (!catId || !cats.some(function (c) { return c.id === catId; })) catId = cats.length ? cats[0].id : null;
    r.categoryId = catId;
    $$('.rec-seg button').forEach(function (b) { b.classList.toggle('active', b.dataset.type === r.type); });
    const grid = $('#rec-cats');
    if (grid) { const top = grid.scrollTop; grid.innerHTML = recCatsHtml(cats, r); grid.scrollTop = top; }
  }

  function selectRecCat(id) {
    const r = ui.record;
    if (!r) return;
    const cats = Store.getCategories(r.type);
    const cat = cats.find(function (c) { return c.id === id; });
    if (!cat) return;
    r.categoryId = id;
    $$('#rec-cats .cat-btn').forEach(function (btn) {
      const on = btn.dataset.id === id;
      btn.classList.toggle('active', on);
      const c = cats.find(function (x) { return x.id === btn.dataset.id; });
      const ico = btn.querySelector('.cat-ico');
      if (c && ico) ico.style.background = hexA(c.color, on ? 1 : 0.16);
    });
  }

  function budgetWarnFor(rec) {
    if (rec.type !== 'expense') return '';
    const month = rec.date.slice(0, 7);
    const budget = Store.getBudget(rec.ledgerId);
    if (budget.totalCents > 0) {
      const sum = Store.getMonthSummary(rec.ledgerId, month);
      if (sum.expenseCents > budget.totalCents) {
        return '本月已超预算 ¥' + fmt(sum.expenseCents - budget.totalCents);
      }
    }
    const cb = budget.categories[rec.categoryId];
    if (cb > 0) {
      const stats = Store.getCategoryStats(rec.ledgerId, month, 'expense');
      const it = stats.items.find(function (i) { return i.categoryId === rec.categoryId; });
      if (it && it.amountCents > cb) {
        const cat = Store.getCategoryById(rec.categoryId);
        return '「' + (cat ? cat.name : '该分类') + '」已超预算 ¥' + fmt(it.amountCents - cb);
      }
    }
    return '';
  }

  function saveRecord(again) {
    const r = ui.record;
    if (!r) return;
    const noteEl = $('#rec-note');
    const dateEl = $('#rec-date');
    const note = noteEl ? noteEl.value.trim() : '';
    let date = dateEl && dateEl.value ? dateEl.value : Store.todayStr();
    if (date > Store.todayStr()) date = Store.todayStr();
    const cents = parseAmountCents(r.amountStr);
    if (!cents) { toast('请先输入金额'); return; }
    if (!r.categoryId) { toast('请选择分类'); return; }
    const wasEdit = r.mode === 'edit';
    let saved;
    try {
      if (wasEdit) {
        saved = Store.updateRecord(r.id, {
          type: r.type, amountCents: cents, categoryId: r.categoryId,
          note: note, date: date, ledgerId: r.ledgerId
        });
      } else {
        saved = Store.addRecord({
          ledgerId: r.ledgerId, type: r.type, amountCents: cents,
          categoryId: r.categoryId, note: note, date: date
        });
      }
    } catch (err) {
      toast(err.message || '保存失败');
      return;
    }
    Store.setLastCategory(r.type, r.categoryId);
    vibrate(8);
    ui.statsCalDay = null;
    const month = saved.date.slice(0, 7);
    const baseMsg = wasEdit ? '修改已保存' : '已记一笔';
    const warn = budgetWarnFor(saved);

    if (again) {
      if (wasEdit) {
        r.mode = 'add'; r.id = null;
        const btn = $('.key-act.primary[data-action="rec-save"]');
        if (btn) btn.textContent = '保存';
        const moreBtn = $('.key-act[data-action="rec-save-more"]');
        if (moreBtn) moreBtn.textContent = '再记一笔';
      }
      r.amountStr = '';
      r.note = '';
      if (noteEl) noteEl.value = '';
      updateRecAmountDisplay();
      toast(warn ? baseMsg + '，' + warn : baseMsg + ' ✓ 继续记下一笔');
      return;
    }

    // 保存并关闭：跳到对应账本的明细页
    if (saved.ledgerId !== currentLedger().id) {
      try { Store.setCurrentLedger(saved.ledgerId); } catch (e) { /* ignore */ }
    }
    ui.tab = 'detail';
    ui.detailMonth = month;
    ui.detailFilter = 'all';
    ui.detailQ = '';
    closeSub();
    renderNav();
    renderView();
    window.scrollTo(0, 0);
    toast(warn ? baseMsg + '，' + warn : baseMsg + ' ✓');
  }

  // ---------- 子页面：预算 ----------
  function subBudget() {
    const ledger = currentLedger();
    const budget = Store.getBudget(ledger.id);
    const month = Store.currentMonth();
    const sum = Store.getMonthSummary(ledger.id, month);
    const cats = Store.getCategories('expense');
    const stats = Store.getCategoryStats(ledger.id, month, 'expense');
    const spentMap = {};
    stats.items.forEach(function (i) { spentMap[i.categoryId] = i.amountCents; });
    const totalVal = budget.totalCents > 0 ? String(budget.totalCents / 100) : '';
    const over = budget.totalCents > 0 && sum.expenseCents > budget.totalCents;
    let nowText = '本月已支出 <b>¥' + fmt(sum.expenseCents) + '</b>';
    if (budget.totalCents > 0) {
      nowText += over
        ? ' · 已超支 <b class="red">¥' + fmt(sum.expenseCents - budget.totalCents) + '</b>'
        : ' · 剩余 <b>¥' + fmt(budget.totalCents - sum.expenseCents) + '</b>';
    }
    const rows = cats.map(function (c) {
      const v = budget.categories[c.id] ? String(budget.categories[c.id] / 100) : '';
      const spent = spentMap[c.id] || 0;
      const b = budget.categories[c.id] || 0;
      const pct = b > 0 ? Math.round((spent / b) * 100) : 0;
      return '<div class="cat-budget-row">' +
        '<span class="cat-ico-sm" style="background:' + hexA(c.color, 0.18) + '">' + esc(c.icon) + '</span>' +
        '<div class="cb-main">' +
          '<div class="cb-name">' + esc(c.name) + '</div>' +
          '<div class="cb-spent' + (b > 0 && spent > b ? ' red' : '') + '">本月已花 ¥' + fmt(spent) + (b > 0 ? ' · ' + (spent > b ? '已超支' : '已用 ' + pct + '%') : '') + '</div>' +
        '</div>' +
        '<input class="input cb-input" data-cat="' + esc(c.id) + '" type="number" inputmode="decimal" min="0" step="0.01" placeholder="不限" value="' + v + '" aria-label="' + esc(c.name) + '预算">' +
        '</div>';
    }).join('');
    return '<div class="page sub-page">' +
      '<header class="sub-header">' +
        '<button class="round-btn ghost" data-action="sub-close" aria-label="返回">' + ICONS.back + '</button>' +
        '<h2>预算设置</h2><span class="sub-header-right"></span>' +
      '</header>' +
      '<div class="sub-body">' +
        '<p class="hint">为账本「' + esc(ledger.icon + ' ' + ledger.name) + '」设置每月预算。留空或填 0 表示不限制，超支时只提醒、不会阻止记账。</p>' +
        '<div class="card">' +
          '<label class="field-label" for="budget-total">每月总预算（元）</label>' +
          '<input class="input big-input" id="budget-total" type="number" inputmode="decimal" min="0" step="0.01" placeholder="不限" value="' + totalVal + '">' +
          '<div class="budget-now">' + nowText + '</div>' +
        '</div>' +
        '<div class="card">' +
          '<h3 class="card-title">分类预算（可选）</h3>' +
          '<div class="cat-budget-list">' + rows + '</div>' +
        '</div>' +
        '<div class="sub-actions">' +
          '<button class="btn ghost block" data-action="budget-clear">清除预算</button>' +
          '<button class="btn primary block" data-action="budget-save">保存预算</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  // ---------- 子页面：分类管理 ----------
  function subCategories() {
    const type = ui.sub.type || 'expense';
    const cats = Store.getCategories(type);
    const st = Store.getState();
    const counts = {};
    st.records.forEach(function (r) { counts[r.categoryId] = (counts[r.categoryId] || 0) + 1; });
    const oId = type === 'income' ? 'inc_other' : 'exp_other';
    const rows = cats.map(function (c) {
      return '<div class="cat-manage-row">' +
        '<span class="cat-ico-sm" style="background:' + hexA(c.color, 0.18) + '">' + esc(c.icon) + '</span>' +
        '<div class="cm-main"><div class="cm-name">' + esc(c.name) + '</div><div class="cm-sub">' + (counts[c.id] || 0) + ' 笔记录</div></div>' +
        '<button class="icon-btn-sm" data-action="cat-edit" data-id="' + esc(c.id) + '" aria-label="编辑分类">' + ICONS.edit + '</button>' +
        (c.id === oId ? '' : '<button class="icon-btn-sm danger" data-action="cat-delete" data-id="' + esc(c.id) + '" aria-label="删除分类">' + ICONS.trash + '</button>') +
        '</div>';
    }).join('');
    return '<div class="page sub-page">' +
      '<header class="sub-header">' +
        '<button class="round-btn ghost" data-action="sub-close" aria-label="返回">' + ICONS.back + '</button>' +
        '<h2>分类管理</h2>' +
        '<button class="btn primary sm" data-action="cat-add">＋ 添加</button>' +
      '</header>' +
      '<div class="sub-body">' +
        '<div class="seg seg-type">' +
          '<button class="' + (type === 'expense' ? 'active' : '') + '" data-action="cat-type" data-type="expense">支出分类</button>' +
          '<button class="' + (type === 'income' ? 'active' : '') + '" data-action="cat-type" data-type="income">收入分类</button>' +
        '</div>' +
        '<div class="card cat-manage-card">' + rows + '</div>' +
        '<p class="hint">删除分类后，该分类下的账单会自动归到「其他」，不会丢失。</p>' +
      '</div>' +
    '</div>';
  }

  // ---------- 子页面：回收站 ----------
  function subTrash() {
    const trash = Store.getTrash();
    const st = Store.getState();
    const catMap = {};
    st.categories.forEach(function (c) { catMap[c.id] = c; });
    const ledgerMap = {};
    st.ledgers.forEach(function (l) { ledgerMap[l.id] = l; });
    let body;
    if (trash.length) {
      body = '<div class="card trash-list">' + trash.map(function (t) {
        const r = t.record;
        const c = catMap[r.categoryId] || { name: '其他', icon: '📦', color: '#90A4AE' };
        const l = ledgerMap[r.ledgerId];
        return '<div class="trash-row">' +
          '<span class="cat-ico-sm" style="background:' + hexA(c.color, 0.18) + '">' + esc(c.icon) + '</span>' +
          '<div class="trash-main">' +
            '<div class="trash-title"><span>' + esc(c.name) + '</span><span class="rec-amt ' + r.type + '">' + (r.type === 'expense' ? '-' : '+') + fmt(r.amountCents) + '</span></div>' +
            '<div class="trash-sub">' + dateLabel(r.date) + (r.note ? ' · ' + esc(r.note) : '') + (l ? ' · ' + esc(l.name) : '') + '</div>' +
          '</div>' +
          '<div class="trash-actions">' +
            '<button class="btn sm soft" data-action="trash-restore" data-id="' + esc(r.id) + '">恢复</button>' +
            '<button class="icon-btn-sm danger" data-action="trash-purge" data-id="' + esc(r.id) + '" aria-label="彻底删除">' + ICONS.trash + '</button>' +
          '</div>' +
        '</div>';
      }).join('') + '</div>';
    } else {
      body = '<div class="empty"><div class="empty-ico">🗑️</div><p>回收站是空的</p></div>';
    }
    return '<div class="page sub-page">' +
      '<header class="sub-header">' +
        '<button class="round-btn ghost" data-action="sub-close" aria-label="返回">' + ICONS.back + '</button>' +
        '<h2>回收站</h2>' +
        (trash.length ? '<button class="btn danger-ghost sm" data-action="trash-empty">清空</button>' : '<span class="sub-header-right"></span>') +
      '</header>' +
      '<div class="sub-body">' +
        '<p class="hint">删除的账单会先放到这里，可随时恢复；彻底删除后无法找回。</p>' +
        body +
      '</div>' +
    '</div>';
  }

  // ---------- 弹层 / 对话框 ----------
  function openSheet(type, params) {
    ui.sheet = Object.assign({}, params || {}, { type: type });
    renderSheet();
  }

  function closeSheet() {
    if (ui.sheet && ui.sheet.type === 'confirm' && ui.confirmResolve) {
      const r = ui.confirmResolve;
      ui.confirmResolve = null;
      ui.sheet = null;
      renderSheet();
      r(false);
      return;
    }
    ui.sheet = null;
    renderSheet();
  }

  function askConfirm(opts) {
    return new Promise(function (resolve) {
      if (ui.confirmResolve) { const old = ui.confirmResolve; ui.confirmResolve = null; old(false); }
      ui.confirmResolve = resolve;
      ui.sheet = {
        type: 'confirm',
        title: opts.title || '请确认',
        message: opts.message || '',
        okText: opts.okText || '确定',
        danger: !!opts.danger
      };
      renderSheet();
    });
  }

  function resolveConfirm(val) {
    const r = ui.confirmResolve;
    ui.confirmResolve = null;
    ui.sheet = null;
    renderSheet();
    if (r) r(val);
  }

  function renderSheet() {
    const root = $('#sheet-root');
    const s = ui.sheet;
    if (!s) { root.innerHTML = ''; return; }
    let inner = '';
    let centered = false;
    if (s.type === 'ledgers') inner = sheetLedgers(s);
    else if (s.type === 'record-detail') inner = sheetRecordDetail(s.id);
    else if (s.type === 'confirm') { inner = sheetConfirm(s); centered = true; }
    else if (s.type === 'ledger-form') { inner = sheetLedgerForm(s); centered = true; }
    else if (s.type === 'category-form') { inner = sheetCategoryForm(s); centered = true; }
    else if (s.type === 'import-confirm') { inner = sheetImportConfirm(s); centered = true; }
    else if (s.type === 'backup') inner = sheetBackup();
    else if (s.type === 'theme') inner = sheetTheme(s);
    else if (s.type === 'install') inner = sheetInstall();
    else if (s.type === 'about') inner = sheetAbout();
    else inner = '';
    root.innerHTML = '<div class="sheet-overlay' + (centered ? ' center' : '') + '" data-action="sheet-backdrop">' +
      '<div class="sheet-card' + (centered ? ' dialog' : '') + '" role="dialog" aria-modal="true">' + inner + '</div>' +
      '</div>';
  }

  function sheetLedgers(s) {
    const st = Store.getState();
    const curId = s.pickMode === 'record' && ui.record ? ui.record.ledgerId : st.currentLedgerId;
    return '<div class="sheet-handle"></div>' +
      '<h3 class="sheet-title">' + (s.pickMode === 'record' ? '选择账本' : '切换账本') + '</h3>' +
      '<div class="ledger-pick-list">' +
        st.ledgers.map(function (l) {
          const on = l.id === curId;
          return '<button class="pick-row' + (on ? ' active' : '') + '" data-action="sheet-pick-ledger" data-id="' + esc(l.id) + '">' +
            '<span class="ledger-ico sm">' + esc(l.icon) + '</span><span class="pick-name">' + esc(l.name) + '</span>' + (on ? ICONS.check : '') +
            '</button>';
        }).join('') +
      '</div>' +
      (s.pickMode === 'record' ? '' : '<button class="btn ghost block" data-action="sheet-goto-ledgers">管理 / 新建账本</button>');
  }

  function sheetRecordDetail(id) {
    const st = Store.getState();
    const r = st.records.find(function (x) { return x.id === id; });
    if (!r) return '<div class="sheet-handle"></div><p class="hint center">这笔账单已不存在</p>';
    const c = Store.getCategoryById(r.categoryId) || { name: '其他', icon: '📦', color: '#90A4AE' };
    const l = st.ledgers.find(function (x) { return x.id === r.ledgerId; });
    return '<div class="sheet-handle"></div>' +
      '<div class="ds-head">' +
        '<span class="cat-ico-sm lg" style="background:' + hexA(c.color, 0.18) + '">' + esc(c.icon) + '</span>' +
        '<div class="ds-cat">' + esc(c.name) + '</div>' +
        '<div class="ds-amt ' + r.type + '">' + (r.type === 'expense' ? '-' : '+') + '¥' + fmt(r.amountCents) + '</div>' +
      '</div>' +
      '<div class="ds-rows">' +
        '<div><span>类型</span><b>' + (r.type === 'expense' ? '支出' : '收入') + '</b></div>' +
        '<div><span>日期</span><b>' + dateLabel(r.date) + '</b></div>' +
        '<div><span>账本</span><b>' + (l ? esc(l.icon + ' ' + l.name) : '—') + '</b></div>' +
        '<div><span>备注</span><b>' + (r.note ? esc(r.note) : '无') + '</b></div>' +
        '<div><span>记录时间</span><b>' + formatDateTime(r.createdAt) + '</b></div>' +
      '</div>' +
      '<div class="ds-actions">' +
        '<button class="btn danger-ghost" data-action="delete-record" data-id="' + esc(r.id) + '">删除</button>' +
        '<button class="btn primary" data-action="edit-record" data-id="' + esc(r.id) + '">编辑</button>' +
      '</div>';
  }

  function sheetConfirm(s) {
    return '<h3 class="dialog-title">' + esc(s.title) + '</h3>' +
      '<p class="dialog-msg">' + esc(s.message) + '</p>' +
      '<div class="dialog-actions">' +
        '<button class="btn ghost" data-action="confirm-cancel">取消</button>' +
        '<button class="btn ' + (s.danger ? 'danger' : 'primary') + '" data-action="confirm-ok">' + esc(s.okText) + '</button>' +
      '</div>';
  }

  function sheetLedgerForm(s) {
    const isEdit = s.mode === 'edit';
    const presets = isEdit ? '' : '<div class="preset-chips">' + Store.LEDGER_PRESETS.map(function (p) {
      return '<button class="chip" data-action="lf-preset" data-name="' + esc(p.name) + '" data-icon="' + esc(p.icon) + '">' + esc(p.icon) + ' ' + esc(p.name) + '</button>';
    }).join('') + '</div>';
    const icons = LEDGER_ICONS.map(function (ic) {
      return '<button class="' + (ic === s.icon ? 'active' : '') + '" data-action="lf-emoji" data-emoji="' + esc(ic) + '">' + esc(ic) + '</button>';
    }).join('');
    return '<h3 class="dialog-title">' + (isEdit ? '编辑账本' : '新建账本') + '</h3>' +
      presets +
      '<label class="field-label" for="lf-name">账本名称</label>' +
      '<input class="input" id="lf-name" type="text" maxlength="12" placeholder="例如：旅行、家庭、装修" value="' + esc(s.name || '') + '" autocomplete="off">' +
      '<label class="field-label">图标</label>' +
      '<div class="emoji-grid small">' + icons + '</div>' +
      '<div class="dialog-actions">' +
        '<button class="btn ghost" data-action="sheet-close">取消</button>' +
        '<button class="btn primary" data-action="lf-save">' + (isEdit ? '保存' : '创建') + '</button>' +
      '</div>';
  }

  function sheetCategoryForm(s) {
    const isEdit = s.mode === 'edit';
    const typeLabel = s.catType === 'expense' ? '支出' : '收入';
    const emojis = Store.EMOJIS.map(function (e) {
      return '<button class="' + (e === s.icon ? 'active' : '') + '" data-action="cf-emoji" data-emoji="' + esc(e) + '">' + esc(e) + '</button>';
    }).join('');
    const colors = Store.CATEGORY_COLORS.map(function (c) {
      return '<button class="color-dot' + (c.toLowerCase() === String(s.color || '').toLowerCase() ? ' active' : '') + '" style="background:' + c + '" data-action="cf-color" data-color="' + c + '" aria-label="颜色 ' + c + '"></button>';
    }).join('');
    return '<h3 class="dialog-title">' + (isEdit ? '编辑' : '添加') + typeLabel + '分类</h3>' +
      '<div class="cf-preview-row">' +
        '<span class="cat-ico-sm lg" id="cf-preview" style="background:' + hexA(s.color, 0.18) + '">' + esc(s.icon) + '</span>' +
        '<input class="input ico-input" id="cf-icon" type="text" maxlength="8" value="' + esc(s.icon) + '" aria-label="分类图标">' +
      '</div>' +
      '<label class="field-label" for="cf-name">分类名称</label>' +
      '<input class="input" id="cf-name" type="text" maxlength="8" placeholder="例如：早餐、奶茶" value="' + esc(s.name || '') + '" autocomplete="off">' +
      '<label class="field-label">选择图标</label>' +
      '<div class="emoji-grid">' + emojis + '</div>' +
      '<label class="field-label">选择颜色</label>' +
      '<div class="color-grid">' + colors + '</div>' +
      '<div class="dialog-actions">' +
        '<button class="btn ghost" data-action="sheet-close">取消</button>' +
        '<button class="btn primary" data-action="cf-save">保存</button>' +
      '</div>';
  }

  function sheetImportConfirm(s) {
    const info = s.info || {};
    const when = info.exportedAt ? formatDateTime(new Date(info.exportedAt).getTime()) : '未知时间';
    return '<h3 class="dialog-title">导入备份</h3>' +
      '<p class="dialog-msg">文件：' + esc(s.fileName || '') + '<br>导出时间：' + when + '<br>' +
      '包含 ' + info.ledgers + ' 个账本、' + info.records + ' 笔账单、' + info.categories + ' 个分类' + (info.trash ? '、' + info.trash + ' 条回收站记录' : '') + '。</p>' +
      '<div class="dialog-col">' +
        '<button class="btn primary block" data-action="import-merge">合并导入<small>保留现有数据，只补充备份里多出来的账单</small></button>' +
        '<button class="btn danger-ghost block" data-action="import-replace">覆盖导入<small>用备份文件完全替换当前所有数据</small></button>' +
        '<button class="btn ghost block" data-action="sheet-close">取消</button>' +
      '</div>';
  }

  function sheetBackup() {
    const ledger = currentLedger();
    const used = Store.storageUsageBytes();
    const usedText = used >= 1024 * 1024 ? (used / 1024 / 1024).toFixed(1) + ' MB' : Math.max(1, Math.round(used / 1024)) + ' KB';
    return '<div class="sheet-handle"></div>' +
      '<h3 class="sheet-title">备份与导出</h3>' +
      '<div class="sheet-list">' +
        '<button class="menu-item" data-action="export-json"><span class="menu-ico">📦</span><span class="menu-main"><span class="menu-name">导出 JSON 备份</span><span class="menu-desc">全部账本、账单、分类、预算，可完整恢复</span></span></button>' +
        '<button class="menu-item" data-action="export-csv"><span class="menu-ico">📊</span><span class="menu-main"><span class="menu-name">导出 CSV 明细</span><span class="menu-desc">当前账本「' + esc(ledger.name) + '」的全部账单，可用 Excel 打开</span></span></button>' +
        '<button class="menu-item" data-action="import-json"><span class="menu-ico">📥</span><span class="menu-main"><span class="menu-name">导入备份文件</span><span class="menu-desc">从 JSON 备份恢复，可选择合并或覆盖</span></span></button>' +
        '<button class="menu-item danger" data-action="clear-all"><span class="menu-ico">⚠️</span><span class="menu-main"><span class="menu-name">清空所有数据</span><span class="menu-desc">恢复到初始状态，无法撤销</span></span></button>' +
      '</div>' +
      '<p class="hint center">本地存储占用约 ' + usedText + '</p>';
  }

  function sheetTheme() {
    const cur = Store.getSettings().theme || 'auto';
    const opts = [['auto', '🔄', '跟随系统', '自动适配浅色 / 深色模式'], ['light', '☀️', '浅色', '始终使用浅色界面'], ['dark', '🌙', '深色', '始终使用深色界面']];
    return '<div class="sheet-handle"></div>' +
      '<h3 class="sheet-title">外观</h3>' +
      '<div class="ledger-pick-list">' +
        opts.map(function (o) {
          return '<button class="pick-row' + (cur === o[0] ? ' active' : '') + '" data-action="set-theme" data-theme="' + o[0] + '">' +
            '<span class="theme-ico">' + o[1] + '</span>' +
            '<span class="pick-name">' + o[2] + '<small>' + o[3] + '</small></span>' +
            (cur === o[0] ? ICONS.check : '') +
            '</button>';
        }).join('') +
      '</div>';
  }

  function sheetInstall() {
    return '<div class="sheet-handle"></div>' +
      '<h3 class="sheet-title">安装到手机桌面</h3>' +
      '<div class="install-steps">' +
        '<div><b>安卓（Chrome / Edge）</b><p>点浏览器右上角菜单「⋮」→「添加到主屏幕」或「安装应用」。</p></div>' +
        '<div><b>iPhone（Safari）</b><p>点底部中间的分享按钮 →「添加到主屏幕」→「添加」。</p></div>' +
        '<div><b>电脑（Chrome / Edge）</b><p>点地址栏右侧的安装图标，或浏览器菜单 →「安装狸小财」。</p></div>' +
      '</div>' +
      '<p class="hint center">安装后从桌面图标打开，全屏无地址栏，断网也能记账。</p>';
  }

  function sheetAbout() {
    return '<div class="sheet-handle"></div>' +
      '<div class="about-head"><img class="app-logo big" src="./icons/icon-192.png" alt="狸小财"><div><div class="about-name">狸小财</div><div class="about-ver">版本 v' + APP_VERSION + ' · 单机版</div></div></div>' +
      '<p class="about-text">一款简洁、无广告、无需登录的手机记账应用，参考「柚子记账」的记账体验而做。招财猫图标寓意「招财进宝、管好小财」。支持多账本、自定义分类、预算提醒、统计图表、日历账单、回收站、JSON 备份与 CSV 导出。</p>' +
      '<p class="about-text">所有数据只保存在你当前设备的浏览器本地存储中，不会上传到任何服务器；清除浏览器数据前请先导出备份。</p>' +
      '<button class="btn ghost block" data-action="sheet-close">知道了</button>';
  }

  // ---------- 导入导出动作 ----------
  function stamp() {
    const d = new Date();
    const p2 = function (n) { return n < 10 ? '0' + n : '' + n; };
    return '' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate());
  }
  function isNativeApp() {
    return !!(window.__nativePlugins || (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()));
  }

  // 保存导出文件：浏览器走 Blob 下载；安卓 App（Capacitor）走 Filesystem + 系统分享面板
  async function saveFile(name, content, mime) {
    if (isNativeApp()) {
      try {
        const plugins = window.__nativePlugins || {};
        const FS = plugins.Filesystem;
        const Share = plugins.Share;
        if (!FS) throw new Error('文件服务不可用');
        const bytes = new TextEncoder().encode(content);
        let bin = '';
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
          bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        }
        const data = btoa(bin);
        const dot = name.lastIndexOf('.');
        const ext = dot >= 0 ? name.slice(dot) : '';
        const safeName = 'lixiaocai-' + Date.now() + ext;
        await FS.writeFile({ path: safeName, data: data, directory: 'CACHE', encoding: 'base64', recursive: true });
        const uriRes = await FS.getUri({ path: safeName, directory: 'CACHE' });
        const uri = uriRes && uriRes.uri ? uriRes.uri : uriRes;
        if (Share && uri) {
          await Share.share({ title: name, url: uri, dialogTitle: '保存或发送备份文件' });
        }
        return true;
      } catch (err) {
        const msg = (err && err.message) || '';
        if (/cancel/i.test(msg)) return true; // 用户取消分享不算失败
        toast('导出失败：' + (msg || '请重试'));
        return false;
      }
    }
    try {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
      return true;
    } catch (e) {
      toast('导出失败：' + (e.message || '浏览器不支持下载'));
      return false;
    }
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      const text = String(reader.result || '');
      try {
        const info = Store.inspectImport(text);
        ui.sheet = { type: 'import-confirm', info: info, fileName: file.name, text: text };
        renderSheet();
      } catch (err) {
        toast(err.message || '无法读取备份文件');
      }
    };
    reader.onerror = function () { toast('读取文件失败'); };
    reader.readAsText(file);
  }

  function refreshAfterImport() {
    ui.detailMonth = Store.currentMonth();
    ui.statsMonth = Store.currentMonth();
    ui.statsCalDay = null;
    ui.detailFilter = 'all';
    ui.detailQ = '';
    applyTheme();
    renderNav();
    renderView();
  }

  // ---------- 事件：点击 ----------
  document.addEventListener('click', async function (e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    try {
      switch (action) {
        // 导航
        case 'nav': {
          const tab = el.dataset.tab;
          if (ui.tab === tab) { window.scrollTo({ top: 0, behavior: 'smooth' }); break; }
          ui.tab = tab;
          renderNav();
          renderView();
          window.scrollTo(0, 0);
          break;
        }
        case 'open-record': openRecordPage(); break;

        // 明细页
        case 'pick-ledger': openSheet('ledgers'); break;
        case 'detail-prev': {
          ui.detailMonth = Store.addMonths(ui.detailMonth, -1);
          renderView();
          window.scrollTo(0, 0);
          break;
        }
        case 'detail-next': {
          const next = Store.addMonths(ui.detailMonth, 1);
          if (next > Store.currentMonth()) break;
          ui.detailMonth = next;
          renderView();
          window.scrollTo(0, 0);
          break;
        }
        case 'detail-this-month': {
          if (ui.detailMonth === Store.currentMonth()) break;
          ui.detailMonth = Store.currentMonth();
          renderView();
          break;
        }
        case 'detail-filter': {
          ui.detailFilter = el.dataset.filter;
          renderView();
          break;
        }
        case 'open-record-detail': openSheet('record-detail', { id: el.dataset.id }); break;
        case 'edit-record': {
          const id = el.dataset.id;
          closeSheet();
          openRecordPage({ mode: 'edit', id: id });
          break;
        }
        case 'delete-record': {
          const id = el.dataset.id;
          const ok = await askConfirm({ title: '删除这笔账单？', message: '删除后可以在「我的 → 回收站」里恢复。', okText: '删除', danger: true });
          if (!ok) break;
          Store.deleteRecord(id);
          renderView();
          toast('已移到回收站');
          break;
        }

        // 统计页
        case 'stats-prev': {
          ui.statsMonth = Store.addMonths(ui.statsMonth, -1);
          ui.statsCalDay = null;
          renderView();
          window.scrollTo(0, 0);
          break;
        }
        case 'stats-next': {
          const next = Store.addMonths(ui.statsMonth, 1);
          if (next > Store.currentMonth()) break;
          ui.statsMonth = next;
          ui.statsCalDay = null;
          renderView();
          window.scrollTo(0, 0);
          break;
        }
        case 'stats-type': {
          const t = el.dataset.type === 'income' ? 'income' : 'expense';
          if (ui.statsType === t) break;
          ui.statsType = t;
          renderView();
          break;
        }
        case 'stats-view': {
          const v = el.dataset.view === 'calendar' ? 'calendar' : 'overview';
          if (ui.statsView === v) break;
          ui.statsView = v;
          renderView();
          break;
        }
        case 'stats-cal-day': {
          const d = Number(el.dataset.day);
          if (!d || ui.statsCalDay === d) break;
          ui.statsCalDay = d;
          renderView();
          break;
        }

        // 账本
        case 'switch-ledger': {
          const id = el.dataset.id;
          if (id === currentLedger().id) break;
          Store.setCurrentLedger(id);
          ui.statsCalDay = null;
          const l = Store.getLedgerById(id);
          renderView();
          toast('已切换到「' + (l ? l.name : '') + '」');
          break;
        }
        case 'add-ledger': openSheet('ledger-form', { mode: 'add', icon: '📒', name: '' }); break;
        case 'edit-ledger': {
          const l = Store.getLedgerById(el.dataset.id);
          if (!l) break;
          openSheet('ledger-form', { mode: 'edit', id: l.id, icon: l.icon, name: l.name });
          break;
        }
        case 'delete-ledger': {
          const l = Store.getLedgerById(el.dataset.id);
          if (!l) break;
          if (Store.getLedgers().length <= 1) { toast('至少保留一个账本'); break; }
          const n = Store.getRecords(l.id).length;
          const ok = await askConfirm({
            title: '删除账本「' + l.name + '」？',
            message: n ? '该账本下的 ' + n + ' 笔账单、预算和回收站记录都会一并删除，无法恢复。' : '该账本的预算也会一并删除。',
            okText: '删除账本', danger: true
          });
          if (!ok) break;
          try { Store.deleteLedger(l.id); } catch (err) { toast(err.message); break; }
          renderView();
          toast('已删除账本');
          break;
        }
        case 'lf-emoji': {
          ui.sheet.icon = el.dataset.emoji;
          $$('.sheet-card .emoji-grid button').forEach(function (b) { b.classList.toggle('active', b.dataset.emoji === ui.sheet.icon); });
          break;
        }
        case 'lf-preset': {
          ui.sheet.icon = el.dataset.icon;
          const nameInput = $('#lf-name');
          if (nameInput) nameInput.value = el.dataset.name;
          $$('.sheet-card .emoji-grid button').forEach(function (b) { b.classList.toggle('active', b.dataset.emoji === ui.sheet.icon); });
          break;
        }
        case 'lf-save': {
          const nameInput = $('#lf-name');
          const name = nameInput ? nameInput.value.trim() : '';
          const isEdit = ui.sheet.mode === 'edit';
          try {
            if (isEdit) Store.updateLedger(ui.sheet.id, { name: name, icon: ui.sheet.icon });
            else Store.addLedger({ name: name, icon: ui.sheet.icon });
          } catch (err) { toast(err.message || '保存失败'); break; }
          closeSheet();
          renderView();
          toast(isEdit ? '账本已更新' : '账本已创建');
          break;
        }

        // 子页面
        case 'open-sub': openSub(el.dataset.sub); break;
        case 'sub-close': {
          const name = ui.sub && ui.sub.name;
          closeSub();
          if (name === 'budget' || name === 'trash') renderView();
          break;
        }

        // 记一笔
        case 'rec-close': closeSub(); break;
        case 'rec-type': setRecordType(el.dataset.type); break;
        case 'rec-cat': selectRecCat(el.dataset.id); break;
        case 'rec-key': pressKey(el.dataset.key); break;
        case 'rec-save': saveRecord(false); break;
        case 'rec-save-more': saveRecord(true); break;
        case 'rec-pick-ledger': {
          if (ui.record) openSheet('ledgers', { pickMode: 'record', currentId: ui.record.ledgerId });
          break;
        }

        // 预算
        case 'budget-save': {
          const totalEl = $('#budget-total');
          const totalRaw = totalEl ? totalEl.value.trim() : '';
          const totalNum = totalRaw === '' ? 0 : Number(totalRaw);
          if (!isFinite(totalNum) || totalNum < 0) { toast('总预算金额不正确'); break; }
          const categories = {};
          let bad = false;
          $$('.cb-input').forEach(function (inp) {
            const raw = inp.value.trim();
            if (raw === '') return;
            const n = Number(raw);
            if (!isFinite(n) || n < 0) { bad = true; return; }
            if (n > 0) categories[inp.dataset.cat] = Math.round(n * 100);
          });
          if (bad) { toast('分类预算金额不正确'); break; }
          try { Store.setBudget(currentLedger().id, { totalCents: Math.round(totalNum * 100), categories: categories }); }
          catch (err) { toast(err.message || '保存失败'); break; }
          closeSub();
          renderView();
          toast('预算已保存');
          break;
        }
        case 'budget-clear': {
          Store.setBudget(currentLedger().id, { totalCents: 0, categories: {} });
          closeSub();
          renderView();
          toast('已清除预算');
          break;
        }

        // 分类管理
        case 'cat-type': {
          ui.sub.type = el.dataset.type === 'income' ? 'income' : 'expense';
          renderSubpage();
          break;
        }
        case 'cat-add': {
          const type = ui.sub.type || 'expense';
          openSheet('category-form', {
            mode: 'add', catType: type,
            icon: type === 'expense' ? '🍽️' : '💰',
            color: Store.CATEGORY_COLORS[Math.floor(Math.random() * Store.CATEGORY_COLORS.length)],
            name: ''
          });
          break;
        }
        case 'cat-edit': {
          const c = Store.getCategoryById(el.dataset.id);
          if (!c) break;
          openSheet('category-form', { mode: 'edit', id: c.id, catType: c.type, icon: c.icon, color: c.color, name: c.name });
          break;
        }
        case 'cat-delete': {
          const c = Store.getCategoryById(el.dataset.id);
          if (!c) break;
          const ok = await askConfirm({ title: '删除分类「' + c.name + '」？', message: '该分类下的账单不会删除，会自动归到「其他」。', okText: '删除', danger: true });
          if (!ok) break;
          let moved = 0;
          try { moved = Store.deleteCategory(c.id); } catch (err) { toast(err.message); break; }
          renderSubpage();
          renderView();
          toast(moved ? '已删除，' + moved + ' 笔账单移到「其他」' : '分类已删除');
          break;
        }
        case 'cf-emoji': {
          ui.sheet.icon = el.dataset.emoji;
          const inp = $('#cf-icon');
          if (inp) inp.value = ui.sheet.icon;
          const prev = $('#cf-preview');
          if (prev) prev.textContent = ui.sheet.icon;
          $$('.sheet-card .emoji-grid button').forEach(function (b) { b.classList.toggle('active', b.dataset.emoji === ui.sheet.icon); });
          break;
        }
        case 'cf-color': {
          ui.sheet.color = el.dataset.color;
          $$('.sheet-card .color-dot').forEach(function (b) { b.classList.toggle('active', b.dataset.color === ui.sheet.color); });
          const prev = $('#cf-preview');
          if (prev) prev.style.background = hexA(ui.sheet.color, 0.18);
          break;
        }
        case 'cf-save': {
          const nameEl = $('#cf-name');
          const iconEl = $('#cf-icon');
          const name = nameEl ? nameEl.value.trim() : '';
          const icon = (iconEl && iconEl.value.trim()) || ui.sheet.icon || '📦';
          if (!name) { toast('请输入分类名称'); break; }
          try {
            if (ui.sheet.mode === 'edit') Store.updateCategory(ui.sheet.id, { name: name, icon: icon, color: ui.sheet.color });
            else Store.addCategory({ type: ui.sheet.catType, name: name, icon: icon, color: ui.sheet.color });
          } catch (err) { toast(err.message || '保存失败'); break; }
          closeSheet();
          renderSubpage();
          renderView();
          toast('分类已保存');
          break;
        }

        // 回收站
        case 'trash-restore': {
          try { Store.restoreRecord(el.dataset.id); } catch (err) { toast(err.message); break; }
          renderSubpage();
          renderView();
          toast('已恢复到原账本');
          break;
        }
        case 'trash-purge': {
          const ok = await askConfirm({ title: '彻底删除这笔账单？', message: '彻底删除后无法恢复。', okText: '彻底删除', danger: true });
          if (!ok) break;
          Store.purgeTrash(el.dataset.id);
          renderSubpage();
          toast('已彻底删除');
          break;
        }
        case 'trash-empty': {
          const ok = await askConfirm({ title: '清空回收站？', message: '回收站里的所有账单都会被彻底删除，无法恢复。', okText: '清空', danger: true });
          if (!ok) break;
          Store.emptyTrash();
          renderSubpage();
          renderView();
          toast('回收站已清空');
          break;
        }

        // 弹层通用
        case 'open-sheet': {
          const name = el.dataset.sheet;
          if (name === 'backup' || name === 'theme' || name === 'install' || name === 'about') openSheet(name);
          break;
        }
        case 'sheet-backdrop': {
          if (e.target.closest('.sheet-card')) break;
          closeSheet();
          break;
        }
        case 'sheet-close': closeSheet(); break;
        case 'sheet-pick-ledger': {
          const id = el.dataset.id;
          const s = ui.sheet;
          if (s && s.pickMode === 'record') {
            const l = Store.getLedgerById(id);
            if (l && ui.record) {
              ui.record.ledgerId = id;
              const pill = $('#rec-ledger-pill');
              if (pill) pill.textContent = l.icon + ' ' + l.name;
            }
            closeSheet();
            break;
          }
          try { Store.setCurrentLedger(id); } catch (err) { toast(err.message); break; }
          ui.statsCalDay = null;
          closeSheet();
          renderView();
          const l2 = Store.getLedgerById(id);
          toast('已切换到「' + (l2 ? l2.name : '') + '」');
          break;
        }
        case 'sheet-goto-ledgers': {
          closeSheet();
          ui.tab = 'ledgers';
          renderNav();
          renderView();
          window.scrollTo(0, 0);
          break;
        }
        case 'confirm-ok': resolveConfirm(true); break;
        case 'confirm-cancel': resolveConfirm(false); break;

        // 备份与导出
        case 'export-json': {
          if (await saveFile('狸小财备份-' + stamp() + '.json', Store.exportJSON(), 'application/json')) {
            closeSheet();
            toast('已导出 JSON 备份');
          }
          break;
        }
        case 'export-csv': {
          const ledger = currentLedger();
          if (await saveFile('狸小财-' + ledger.name + '-' + stamp() + '.csv', Store.exportCSV(ledger.id), 'text/csv;charset=utf-8')) {
            closeSheet();
            toast('已导出 CSV 明细');
          }
          break;
        }
        case 'import-json': {
          const inp = $('#import-file');
          if (inp) { inp.value = ''; inp.click(); }
          break;
        }
        case 'import-merge': {
          const text = ui.sheet && ui.sheet.text;
          if (!text) break;
          try {
            const res = Store.importData(text, 'merge');
            closeSheet();
            refreshAfterImport();
            toast('合并完成：新增 ' + res.addedRecords + ' 笔账单' + (res.addedLedgers ? '、' + res.addedLedgers + ' 个账本' : ''));
          } catch (err) { toast(err.message || '导入失败'); }
          break;
        }
        case 'import-replace': {
          const text = ui.sheet && ui.sheet.text;
          if (!text) break;
          const ok = await askConfirm({
            title: '覆盖导入？',
            message: '当前设备上的所有账本、账单、分类和预算都会被备份文件替换，无法撤销。',
            okText: '覆盖导入', danger: true
          });
          if (!ok) { openSheet('backup'); break; }
          try {
            const res = Store.importData(text, 'replace');
            closeSheet();
            refreshAfterImport();
            toast('导入完成：' + res.records + ' 笔账单、' + res.ledgers + ' 个账本');
          } catch (err) { closeSheet(); toast(err.message || '导入失败'); }
          break;
        }
        case 'clear-all': {
          const ok1 = await askConfirm({
            title: '清空所有数据？',
            message: '所有账本、账单、分类、预算和回收站都会被删除，并恢复到初始状态。',
            okText: '继续', danger: true
          });
          if (!ok1) { openSheet('backup'); break; }
          const ok2 = await askConfirm({
            title: '再次确认',
            message: '此操作无法撤销。建议先导出 JSON 备份。确定要清空吗？',
            okText: '确定清空', danger: true
          });
          if (!ok2) { openSheet('backup'); break; }
          Store.resetAll();
          closeSheet();
          ui.detailMonth = Store.currentMonth();
          ui.statsMonth = Store.currentMonth();
          ui.statsCalDay = null;
          ui.detailFilter = 'all';
          ui.detailQ = '';
          ui.tab = 'detail';
          renderAll();
          window.scrollTo(0, 0);
          toast('已清空所有数据');
          break;
        }

        // 外观
        case 'set-theme': {
          const theme = ['auto', 'light', 'dark'].indexOf(el.dataset.theme) >= 0 ? el.dataset.theme : 'auto';
          Store.setSetting('theme', theme);
          applyTheme();
          closeSheet();
          renderView();
          toast('外观已切换');
          break;
        }
      }
    } catch (err) {
      console.error(err);
      toast((err && err.message) || '操作失败，请重试');
    }
  });

  // 键盘：账本卡片回车切换（桌面端）
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (ui.sheet) {
        if (ui.sheet.type === 'confirm') resolveConfirm(false);
        else closeSheet();
      } else if (ui.sub) {
        closeSub();
      }
      return;
    }
    if (e.key === 'Enter' && e.target && e.target.classList && e.target.classList.contains('ledger-card')) {
      e.target.click();
      return;
    }
    if (ui.sub && ui.sub.name === 'record') {
      const ae = document.activeElement;
      const tag = ae ? ae.tagName : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (/^[0-9.]$/.test(e.key)) { e.preventDefault(); pressKey(e.key); }
      else if (e.key === 'Backspace') { e.preventDefault(); pressKey('del'); }
    }
  });

  // 输入事件
  document.addEventListener('input', function (e) {
    const t = e.target;
    if (!t || !t.id) return;
    if (t.id === 'search-input') {
      ui.detailQ = t.value.trim();
      renderDetailList();
    } else if (t.id === 'cf-icon') {
      if (ui.sheet) ui.sheet.icon = t.value.trim();
      const prev = $('#cf-preview');
      if (prev) prev.textContent = t.value || ' ';
      $$('.sheet-card .emoji-grid button').forEach(function (b) {
        b.classList.toggle('active', ui.sheet && b.dataset.emoji === ui.sheet.icon);
      });
    } else if (t.id === 'rec-note' && ui.record) {
      ui.record.note = t.value;
    }
  });

  document.addEventListener('change', function (e) {
    const t = e.target;
    if (!t) return;
    if (t.id === 'rec-date' && ui.record) {
      if (!t.value) t.value = Store.todayStr();
      else if (t.value > Store.todayStr()) t.value = Store.todayStr();
      ui.record.date = t.value;
    } else if (t.id === 'import-file') {
      const f = t.files && t.files[0];
      t.value = '';
      handleImportFile(f);
    }
  });

  // 跟随系统主题变化时刷新主题色
  if (window.matchMedia) {
    try {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
    } catch (e) { /* 旧浏览器忽略 */ }
  }

  // ---------- 启动 ----------
  function init() {
    renderAll();
    if (!isNativeApp() && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () { /* 离线缓存不可用时忽略 */ });
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
