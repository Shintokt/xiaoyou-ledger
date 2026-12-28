/*
 * 小柚记账 — 数据层
 * 所有数据保存在浏览器 localStorage 中，金额统一以「分」为单位的整数存储。
 * 不依赖任何第三方库；同时兼容 Node 环境以便做单元测试。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LedgerStore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'xiaoyou_ledger_v1';
  const VERSION = 1;

  const LEDGER_PRESETS = [
    { name: '个人生活', icon: '🏠' },
    { name: '旅行', icon: '✈️' },
    { name: '家庭', icon: '👨‍👩‍👧' },
    { name: '宠物', icon: '🐱' },
    { name: '装修', icon: '🔨' },
    { name: '大学生', icon: '🎓' },
    { name: 'AA', icon: '👥' },
    { name: '健身', icon: '💪' },
    { name: '汽车', icon: '🚗' },
    { name: '宝宝', icon: '👶' },
    { name: '报销', icon: '🧾' }
  ];

  const CATEGORY_COLORS = [
    '#FF8A65', '#F06292', '#BA68C8', '#9575CD', '#7986CB', '#64B5F6',
    '#4FC3F7', '#4DB6AC', '#81C784', '#AED581', '#FFD54F', '#FFB74D',
    '#A1887F', '#90A4AE', '#E57373', '#4DD0E1'
  ];

  const EMOJIS = [
    '🍚', '🍜', '🍔', '🍰', '☕', '🍺', '🍎', '🥬', '🍉', '🥤', '🍦', '🍞',
    '🚌', '🚇', '🚕', '⛽', '🚲', '🛍️', '👕', '👟', '💄', '🧴', '💍', '🛋️',
    '🏠', '💡', '💧', '📱', '💊', '🏥', '📚', '🎮', '🎬', '🎵', '✈️', '🏨',
    '🎁', '🧧', '🐱', '🐶', '👶', '💪', '⚽', '🚗', '🔨', '🎓', '💼', '💰',
    '📈', '🧾', '💵', '📦', '🎯', '📝', '🧹', '🛠️', '🌸', '👨‍👩‍👧', '🍊', '⭐'
  ];

  const DEFAULT_CATEGORIES = [
    // 支出
    { id: 'exp_food', type: 'expense', name: '餐饮', icon: '🍚', color: '#FF8A65' },
    { id: 'exp_transport', type: 'expense', name: '交通', icon: '🚌', color: '#64B5F6' },
    { id: 'exp_shopping', type: 'expense', name: '购物', icon: '🛍️', color: '#F06292' },
    { id: 'exp_daily', type: 'expense', name: '日用', icon: '🧴', color: '#BA68C8' },
    { id: 'exp_housing', type: 'expense', name: '住房', icon: '🏠', color: '#9575CD' },
    { id: 'exp_fun', type: 'expense', name: '娱乐', icon: '🎮', color: '#4DB6AC' },
    { id: 'exp_medical', type: 'expense', name: '医疗', icon: '💊', color: '#E57373' },
    { id: 'exp_study', type: 'expense', name: '教育', icon: '📚', color: '#7986CB' },
    { id: 'exp_phone', type: 'expense', name: '通讯', icon: '📱', color: '#4FC3F7' },
    { id: 'exp_clothes', type: 'expense', name: '服饰', icon: '👕', color: '#FFB74D' },
    { id: 'exp_fruit', type: 'expense', name: '水果', icon: '🍎', color: '#81C784' },
    { id: 'exp_sport', type: 'expense', name: '运动', icon: '⚽', color: '#4DD0E1' },
    { id: 'exp_social', type: 'expense', name: '人情', icon: '🎁', color: '#FFD54F' },
    { id: 'exp_travel', type: 'expense', name: '旅行', icon: '✈️', color: '#26A69A' },
    { id: 'exp_pet', type: 'expense', name: '宠物', icon: '🐱', color: '#A1887F' },
    { id: 'exp_other', type: 'expense', name: '其他', icon: '📦', color: '#90A4AE' },
    // 收入
    { id: 'inc_salary', type: 'income', name: '工资', icon: '💰', color: '#66BB6A' },
    { id: 'inc_bonus', type: 'income', name: '奖金', icon: '🧧', color: '#EF5350' },
    { id: 'inc_parttime', type: 'income', name: '兼职', icon: '💼', color: '#5C6BC0' },
    { id: 'inc_invest', type: 'income', name: '理财', icon: '📈', color: '#26A69A' },
    { id: 'inc_redpacket', type: 'income', name: '红包', icon: '🎁', color: '#FFA726' },
    { id: 'inc_reimburse', type: 'income', name: '报销', icon: '🧾', color: '#78909C' },
    { id: 'inc_other', type: 'income', name: '其他', icon: '💵', color: '#90A4AE' }
  ];

  // ---------- 存储适配 ----------
  let storage = null;
  try { if (typeof localStorage !== 'undefined') storage = localStorage; } catch (e) { storage = null; }
  const mem = {};
  let state = null;

  function rawGet() {
    if (storage) { try { const v = storage.getItem(STORAGE_KEY); if (v != null) return v; } catch (e) { /* ignore */ } }
    return mem[STORAGE_KEY] || null;
  }
  function rawSet(v) {
    if (storage) {
      try { storage.setItem(STORAGE_KEY, v); mem[STORAGE_KEY] = v; return; }
      catch (e) {
        const quota = e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014);
        if (quota) throw new Error('本地存储空间不足，请先导出备份并清理旧数据');
      }
    }
    mem[STORAGE_KEY] = v;
  }
  function _setStorage(s) {
    // 仅供测试使用
    storage = s; state = null;
    for (const k of Object.keys(mem)) delete mem[k];
  }

  // ---------- 工具函数 ----------
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function uid(prefix) { return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function todayStr(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function currentMonth() { return todayStr().slice(0, 7); }
  function isValidDate(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s); }
  function addMonths(month, delta) {
    const parts = month.split('-').map(Number);
    const d = new Date(parts[0], parts[1] - 1 + delta, 1);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  }
  function daysInMonth(month) {
    const parts = month.split('-').map(Number);
    return new Date(parts[0], parts[1], 0).getDate();
  }
  function otherId(type) { return type === 'income' ? 'inc_other' : 'exp_other'; }
  function isHexColor(v) { return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v); }

  function defaultState() {
    const now = Date.now();
    return {
      version: VERSION,
      meta: { createdAt: now },
      ledgers: [{ id: 'ld_default', name: '个人生活', icon: '🏠', createdAt: now }],
      currentLedgerId: 'ld_default',
      categories: DEFAULT_CATEGORIES.map(function (c) { return Object.assign({}, c); }),
      records: [],
      budgets: {},
      settings: { theme: 'auto', lastCategory: { expense: 'exp_food', income: 'inc_salary' } },
      trash: []
    };
  }

  function ensureOther(s, type) {
    const id = otherId(type);
    if (!s.categories.some(function (c) { return c.id === id; })) {
      s.categories.push({ id: id, type: type, name: '其他', icon: type === 'expense' ? '📦' : '💵', color: '#90A4AE' });
    }
  }

  // 把任意来源的数据（本地存储 / 导入文件）整理成合法结构
  function normalizeLoaded(raw) {
    const base = defaultState();
    if (!raw || typeof raw !== 'object') return base;
    const s = {
      version: VERSION,
      meta: { createdAt: Number(raw.meta && raw.meta.createdAt) || Date.now() },
      ledgers: [],
      currentLedgerId: null,
      categories: [],
      records: [],
      budgets: {},
      settings: Object.assign({}, base.settings, raw.settings && typeof raw.settings === 'object' ? raw.settings : {}),
      trash: []
    };
    if (!s.settings.lastCategory || typeof s.settings.lastCategory !== 'object') {
      s.settings.lastCategory = { expense: 'exp_food', income: 'inc_salary' };
    }
    if (['auto', 'light', 'dark'].indexOf(s.settings.theme) < 0) s.settings.theme = 'auto';

    if (Array.isArray(raw.ledgers)) {
      raw.ledgers.forEach(function (l) {
        if (!l || typeof l.id !== 'string' || !l.id || typeof l.name !== 'string' || !l.name.trim()) return;
        if (s.ledgers.some(function (x) { return x.id === l.id; })) return;
        s.ledgers.push({
          id: l.id,
          name: l.name.trim().slice(0, 20),
          icon: typeof l.icon === 'string' && l.icon ? l.icon.slice(0, 8) : '📒',
          createdAt: Number(l.createdAt) || Date.now()
        });
      });
    }
    if (!s.ledgers.length) s.ledgers = base.ledgers;
    s.currentLedgerId = s.ledgers.some(function (l) { return l.id === raw.currentLedgerId; }) ? raw.currentLedgerId : s.ledgers[0].id;

    if (Array.isArray(raw.categories)) {
      raw.categories.forEach(function (c) {
        if (!c || typeof c.id !== 'string' || !c.id || typeof c.name !== 'string' || !c.name.trim()) return;
        if (c.type !== 'expense' && c.type !== 'income') return;
        if (s.categories.some(function (x) { return x.id === c.id; })) return;
        s.categories.push({
          id: c.id,
          type: c.type,
          name: c.name.trim().slice(0, 12),
          icon: typeof c.icon === 'string' && c.icon ? c.icon.slice(0, 8) : '📦',
          color: isHexColor(c.color) ? c.color : '#90A4AE'
        });
      });
    }
    if (!s.categories.some(function (c) { return c.type === 'expense'; })) {
      base.categories.filter(function (c) { return c.type === 'expense'; }).forEach(function (c) { s.categories.push(Object.assign({}, c)); });
    }
    if (!s.categories.some(function (c) { return c.type === 'income'; })) {
      base.categories.filter(function (c) { return c.type === 'income'; }).forEach(function (c) { s.categories.push(Object.assign({}, c)); });
    }
    ensureOther(s, 'expense');
    ensureOther(s, 'income');

    const ledgerIds = {};
    s.ledgers.forEach(function (l) { ledgerIds[l.id] = true; });
    const catMap = {};
    s.categories.forEach(function (c) { catMap[c.id] = c; });

    function sanitizeRecord(r) {
      if (!r || typeof r !== 'object') return null;
      if (r.type !== 'expense' && r.type !== 'income') return null;
      const amt = Math.round(Number(r.amountCents));
      if (!isFinite(amt) || amt <= 0) return null;
      const date = isValidDate(r.date) ? r.date : todayStr();
      const ledgerId = ledgerIds[r.ledgerId] ? r.ledgerId : s.ledgers[0].id;
      let cat = catMap[r.categoryId];
      if (!cat || cat.type !== r.type) cat = catMap[otherId(r.type)];
      const createdAt = Number(r.createdAt) || Date.now();
      return {
        id: typeof r.id === 'string' && r.id ? r.id.slice(0, 60) : uid('rec'),
        ledgerId: ledgerId,
        type: r.type,
        amountCents: amt,
        categoryId: cat.id,
        note: typeof r.note === 'string' ? r.note.slice(0, 100) : '',
        date: date,
        createdAt: createdAt,
        updatedAt: Number(r.updatedAt) || createdAt
      };
    }

    if (Array.isArray(raw.records)) {
      const seen = {};
      raw.records.forEach(function (r) {
        const x = sanitizeRecord(r);
        if (!x || seen[x.id]) return;
        seen[x.id] = true;
        s.records.push(x);
      });
    }
    if (Array.isArray(raw.trash)) {
      raw.trash.forEach(function (t) {
        if (!t || typeof t !== 'object') return;
        const rec = sanitizeRecord(t.record || t);
        if (!rec) return;
        s.trash.push({ record: rec, deletedAt: Number(t.deletedAt) || Date.now() });
      });
    }
    if (raw.budgets && typeof raw.budgets === 'object') {
      Object.keys(raw.budgets).forEach(function (lid) {
        const b = raw.budgets[lid];
        if (!ledgerIds[lid] || !b || typeof b !== 'object') return;
        const nb = { totalCents: Math.max(0, Math.round(Number(b.totalCents) || 0)), categories: {} };
        if (b.categories && typeof b.categories === 'object') {
          Object.keys(b.categories).forEach(function (cid) {
            const val = Math.round(Number(b.categories[cid]) || 0);
            if (val > 0 && catMap[cid] && catMap[cid].type === 'expense') nb.categories[cid] = val;
          });
        }
        if (nb.totalCents > 0 || Object.keys(nb.categories).length) s.budgets[lid] = nb;
      });
    }
    return s;
  }

  function load() {
    if (state) return state;
    const raw = rawGet();
    if (raw) {
      try { state = normalizeLoaded(JSON.parse(raw)); }
      catch (e) { state = defaultState(); }
    } else {
      state = defaultState();
    }
    return state;
  }

  function save() { rawSet(JSON.stringify(state)); }

  // ---------- 账本 ----------
  function getLedgers() { load(); return state.ledgers.map(function (l) { return Object.assign({}, l); }); }
  function getLedgerById(id) { load(); return state.ledgers.find(function (l) { return l.id === id; }) || null; }
  function getCurrentLedger() {
    load();
    return state.ledgers.find(function (l) { return l.id === state.currentLedgerId; }) || state.ledgers[0];
  }
  function setCurrentLedger(id) {
    load();
    if (!state.ledgers.some(function (l) { return l.id === id; })) throw new Error('账本不存在');
    state.currentLedgerId = id;
    save();
  }
  function addLedger(input) {
    load();
    const name = String((input && input.name) || '').trim().slice(0, 20);
    if (!name) throw new Error('请输入账本名称');
    if (state.ledgers.some(function (l) { return l.name === name; })) throw new Error('已有同名账本');
    const ledger = {
      id: uid('ld'),
      name: name,
      icon: String((input && input.icon) || '📒').slice(0, 8),
      createdAt: Date.now()
    };
    state.ledgers.push(ledger);
    save();
    return Object.assign({}, ledger);
  }
  function updateLedger(id, patch) {
    load();
    const l = state.ledgers.find(function (x) { return x.id === id; });
    if (!l) throw new Error('账本不存在');
    if (patch && patch.name !== undefined) {
      const name = String(patch.name).trim().slice(0, 20);
      if (!name) throw new Error('请输入账本名称');
      if (state.ledgers.some(function (x) { return x.id !== id && x.name === name; })) throw new Error('已有同名账本');
      l.name = name;
    }
    if (patch && patch.icon !== undefined) l.icon = String(patch.icon || '📒').slice(0, 8);
    save();
    return Object.assign({}, l);
  }
  function deleteLedger(id) {
    load();
    if (state.ledgers.length <= 1) throw new Error('至少保留一个账本');
    const idx = state.ledgers.findIndex(function (x) { return x.id === id; });
    if (idx < 0) throw new Error('账本不存在');
    state.ledgers.splice(idx, 1);
    state.records = state.records.filter(function (r) { return r.ledgerId !== id; });
    state.trash = state.trash.filter(function (t) { return t.record.ledgerId !== id; });
    delete state.budgets[id];
    if (state.currentLedgerId === id) state.currentLedgerId = state.ledgers[0].id;
    save();
  }

  // ---------- 分类 ----------
  function getCategories(type) {
    load();
    return state.categories.filter(function (c) { return !type || c.type === type; }).map(function (c) { return Object.assign({}, c); });
  }
  function getCategoryById(id) {
    load();
    const c = state.categories.find(function (x) { return x.id === id; });
    return c ? Object.assign({}, c) : null;
  }
  function addCategory(input) {
    load();
    const type = input && input.type === 'income' ? 'income' : 'expense';
    const name = String((input && input.name) || '').trim().slice(0, 12);
    if (!name) throw new Error('请输入分类名称');
    if (state.categories.some(function (c) { return c.type === type && c.name === name; })) throw new Error('已有同名分类');
    const cat = {
      id: uid('cat'),
      type: type,
      name: name,
      icon: String((input && input.icon) || (type === 'expense' ? '📦' : '💵')).slice(0, 8),
      color: isHexColor(input && input.color) ? input.color : '#90A4AE'
    };
    const oIdx = state.categories.findIndex(function (c) { return c.id === otherId(type); });
    if (oIdx >= 0) state.categories.splice(oIdx, 0, cat); else state.categories.push(cat);
    save();
    return Object.assign({}, cat);
  }
  function updateCategory(id, patch) {
    load();
    const cat = state.categories.find(function (c) { return c.id === id; });
    if (!cat) throw new Error('分类不存在');
    if (patch && patch.name !== undefined) {
      const name = String(patch.name).trim().slice(0, 12);
      if (!name) throw new Error('请输入分类名称');
      if (state.categories.some(function (c) { return c.id !== id && c.type === cat.type && c.name === name; })) throw new Error('已有同名分类');
      cat.name = name;
    }
    if (patch && patch.icon !== undefined) cat.icon = String(patch.icon || '📦').slice(0, 8);
    if (patch && patch.color !== undefined && isHexColor(patch.color)) cat.color = patch.color;
    save();
    return Object.assign({}, cat);
  }
  function deleteCategory(id) {
    load();
    if (id === 'exp_other' || id === 'inc_other') throw new Error('「其他」是保留分类，不能删除');
    const idx = state.categories.findIndex(function (c) { return c.id === id; });
    if (idx < 0) throw new Error('分类不存在');
    const cat = state.categories[idx];
    if (cat.id === otherId(cat.type)) throw new Error('「其他」是保留分类，不能删除');
    const other = otherId(cat.type);
    let moved = 0;
    state.records.forEach(function (r) { if (r.categoryId === id) { r.categoryId = other; moved++; } });
    state.trash.forEach(function (t) { if (t.record.categoryId === id) t.record.categoryId = other; });
    Object.keys(state.budgets).forEach(function (lid) {
      const b = state.budgets[lid];
      if (b.categories && b.categories[id]) delete b.categories[id];
    });
    state.categories.splice(idx, 1);
    if (state.settings.lastCategory && state.settings.lastCategory[cat.type] === id) {
      state.settings.lastCategory[cat.type] = other;
    }
    save();
    return moved;
  }

  // ---------- 账单 ----------
  function addRecord(input) {
    load();
    const type = input && input.type === 'income' ? 'income' : 'expense';
    const amountCents = Math.round(Number(input && input.amountCents));
    if (!isFinite(amountCents) || amountCents <= 0) throw new Error('金额必须大于 0');
    if (amountCents > 9999999999) throw new Error('金额太大啦');
    const ledger = state.ledgers.find(function (l) { return l.id === input.ledgerId; }) ||
      state.ledgers.find(function (l) { return l.id === state.currentLedgerId; }) || state.ledgers[0];
    let cat = state.categories.find(function (c) { return c.id === input.categoryId && c.type === type; });
    if (!cat) cat = state.categories.find(function (c) { return c.id === otherId(type); });
    const now = Date.now();
    const rec = {
      id: uid('rec'),
      ledgerId: ledger.id,
      type: type,
      amountCents: amountCents,
      categoryId: cat.id,
      note: String((input && input.note) || '').trim().slice(0, 100),
      date: isValidDate(input && input.date) ? input.date : todayStr(),
      createdAt: now,
      updatedAt: now
    };
    state.records.push(rec);
    save();
    return Object.assign({}, rec);
  }
  function updateRecord(id, patch) {
    load();
    const rec = state.records.find(function (r) { return r.id === id; });
    if (!rec) throw new Error('账单不存在');
    patch = patch || {};
    if (patch.type !== undefined) rec.type = patch.type === 'income' ? 'income' : 'expense';
    if (patch.amountCents !== undefined) {
      const amt = Math.round(Number(patch.amountCents));
      if (!isFinite(amt) || amt <= 0) throw new Error('金额必须大于 0');
      if (amt > 9999999999) throw new Error('金额太大啦');
      rec.amountCents = amt;
    }
    if (patch.ledgerId !== undefined && state.ledgers.some(function (l) { return l.id === patch.ledgerId; })) rec.ledgerId = patch.ledgerId;
    if (patch.categoryId !== undefined) {
      const cat = state.categories.find(function (c) { return c.id === patch.categoryId && c.type === rec.type; });
      rec.categoryId = cat ? cat.id : otherId(rec.type);
    } else {
      // 类型变了但分类没变时，保证分类与类型一致
      const cat = state.categories.find(function (c) { return c.id === rec.categoryId; });
      if (!cat || cat.type !== rec.type) rec.categoryId = otherId(rec.type);
    }
    if (patch.note !== undefined) rec.note = String(patch.note || '').trim().slice(0, 100);
    if (patch.date !== undefined && isValidDate(patch.date)) rec.date = patch.date;
    rec.updatedAt = Date.now();
    save();
    return Object.assign({}, rec);
  }
  function deleteRecord(id) {
    load();
    const idx = state.records.findIndex(function (r) { return r.id === id; });
    if (idx < 0) throw new Error('账单不存在');
    const rec = state.records.splice(idx, 1)[0];
    state.trash.push({ record: rec, deletedAt: Date.now() });
    save();
  }
  function getTrash() {
    load();
    return state.trash.map(function (t) { return { record: Object.assign({}, t.record), deletedAt: t.deletedAt }; })
      .sort(function (a, b) { return b.deletedAt - a.deletedAt; });
  }
  function restoreRecord(id) {
    load();
    const idx = state.trash.findIndex(function (t) { return t.record.id === id; });
    if (idx < 0) throw new Error('回收站里没有这笔账单');
    const entry = state.trash.splice(idx, 1)[0];
    const rec = entry.record;
    if (!state.ledgers.some(function (l) { return l.id === rec.ledgerId; })) rec.ledgerId = state.ledgers[0].id;
    const cat = state.categories.find(function (c) { return c.id === rec.categoryId && c.type === rec.type; });
    if (!cat) rec.categoryId = otherId(rec.type);
    rec.updatedAt = Date.now();
    state.records.push(rec);
    save();
    return Object.assign({}, rec);
  }
  function purgeTrash(id) {
    load();
    state.trash = state.trash.filter(function (t) { return t.record.id !== id; });
    save();
  }
  function emptyTrash() { load(); state.trash = []; save(); }

  function getRecords(ledgerId, opts) {
    load();
    opts = opts || {};
    const q = String(opts.q || '').trim().toLowerCase();
    const terms = q ? q.split(/\s+/).filter(Boolean) : [];
    const catMap = {};
    state.categories.forEach(function (c) { catMap[c.id] = c; });
    const out = state.records.filter(function (r) {
      if (ledgerId && r.ledgerId !== ledgerId) return false;
      if (opts.month && r.date.slice(0, 7) !== opts.month) return false;
      if (opts.type && r.type !== opts.type) return false;
      if (terms.length) {
        const cat = catMap[r.categoryId];
        const hay = ((r.note || '') + ' ' + (cat ? cat.name : '') + ' ' + (r.amountCents / 100).toFixed(2)).toLowerCase();
        for (let i = 0; i < terms.length; i++) if (hay.indexOf(terms[i]) < 0) return false;
      }
      return true;
    });
    out.sort(function (a, b) {
      if (a.date < b.date) return 1;
      if (a.date > b.date) return -1;
      return b.createdAt - a.createdAt;
    });
    return out.map(function (r) { return Object.assign({}, r); });
  }

  // ---------- 统计 ----------
  function getMonthSummary(ledgerId, month) {
    load();
    let expenseCents = 0, incomeCents = 0, count = 0;
    state.records.forEach(function (r) {
      if (r.ledgerId !== ledgerId || r.date.slice(0, 7) !== month) return;
      count++;
      if (r.type === 'expense') expenseCents += r.amountCents; else incomeCents += r.amountCents;
    });
    return { expenseCents: expenseCents, incomeCents: incomeCents, balanceCents: incomeCents - expenseCents, count: count };
  }

  // 某月每天的合计金额（分），返回 { '1': cents, '2': cents, ... }
  function getDailyTotals(ledgerId, month, type) {
    load();
    const out = {};
    state.records.forEach(function (r) {
      if (r.ledgerId !== ledgerId || r.date.slice(0, 7) !== month) return;
      if (type && r.type !== type) return;
      const d = Number(r.date.slice(8, 10));
      out[d] = (out[d] || 0) + r.amountCents;
    });
    return out;
  }

  function getCategoryStats(ledgerId, month, type) {
    load();
    const catMap = {};
    state.categories.forEach(function (c) { catMap[c.id] = c; });
    const map = {};
    const list = [];
    let total = 0;
    state.records.forEach(function (r) {
      if (r.ledgerId !== ledgerId || r.date.slice(0, 7) !== month || r.type !== type) return;
      total += r.amountCents;
      let e = map[r.categoryId];
      if (!e) {
        const c = catMap[r.categoryId] || { name: '其他', icon: '📦', color: '#90A4AE' };
        e = { categoryId: r.categoryId, name: c.name, icon: c.icon, color: c.color, amountCents: 0, count: 0 };
        map[r.categoryId] = e;
        list.push(e);
      }
      e.amountCents += r.amountCents;
      e.count++;
    });
    list.sort(function (a, b) { return b.amountCents - a.amountCents; });
    list.forEach(function (x) { x.pct = total > 0 ? (x.amountCents / total) * 100 : 0; });
    return { totalCents: total, items: list };
  }

  function getTrend(ledgerId, endMonth, months, type) {
    load();
    const buckets = {};
    for (let i = months - 1; i >= 0; i--) buckets[addMonths(endMonth, -i)] = 0;
    state.records.forEach(function (r) {
      if (r.ledgerId !== ledgerId || r.type !== type) return;
      const m = r.date.slice(0, 7);
      if (Object.prototype.hasOwnProperty.call(buckets, m)) buckets[m] += r.amountCents;
    });
    return Object.keys(buckets).sort().map(function (m) { return { month: m, amountCents: buckets[m] }; });
  }

  function getOverallStats(ledgerId) {
    load();
    const dates = {};
    let count = 0, totalExpenseCents = 0, totalIncomeCents = 0;
    state.records.forEach(function (r) {
      if (ledgerId && r.ledgerId !== ledgerId) return;
      count++;
      dates[r.date] = true;
      if (r.type === 'expense') totalExpenseCents += r.amountCents; else totalIncomeCents += r.amountCents;
    });
    const created = new Date(state.meta.createdAt); created.setHours(0, 0, 0, 0);
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const usedDays = Math.max(1, Math.floor((now - created) / 86400000) + 1);
    return {
      bookkeepingDays: Object.keys(dates).length,
      usedDays: usedDays,
      count: count,
      totalExpenseCents: totalExpenseCents,
      totalIncomeCents: totalIncomeCents
    };
  }

  // ---------- 预算 ----------
  function getBudget(ledgerId) {
    load();
    const b = state.budgets[ledgerId];
    return b ? { totalCents: b.totalCents || 0, categories: Object.assign({}, b.categories || {}) } : { totalCents: 0, categories: {} };
  }
  function setBudget(ledgerId, budget) {
    load();
    if (!state.ledgers.some(function (l) { return l.id === ledgerId; })) throw new Error('账本不存在');
    const totalCents = Math.max(0, Math.round(Number(budget && budget.totalCents) || 0));
    const categories = {};
    if (budget && budget.categories) {
      Object.keys(budget.categories).forEach(function (cid) {
        const val = Math.max(0, Math.round(Number(budget.categories[cid]) || 0));
        const c = state.categories.find(function (x) { return x.id === cid && x.type === 'expense'; });
        if (val > 0 && c) categories[cid] = val;
      });
    }
    if (totalCents > 0 || Object.keys(categories).length) state.budgets[ledgerId] = { totalCents: totalCents, categories: categories };
    else delete state.budgets[ledgerId];
    save();
  }

  // ---------- 设置 ----------
  function getSettings() { load(); return state.settings; }
  function setSetting(key, value) { load(); state.settings[key] = value; save(); }
  function getLastCategory(type) {
    load();
    const id = state.settings.lastCategory && state.settings.lastCategory[type];
    return state.categories.some(function (c) { return c.id === id && c.type === type; }) ? id : null;
  }
  function setLastCategory(type, id) {
    load();
    if (!state.settings.lastCategory) state.settings.lastCategory = {};
    state.settings.lastCategory[type] = id;
    save();
  }

  // ---------- 导入导出 ----------
  function exportJSON() {
    load();
    const data = Object.assign({}, state, { app: 'xiaoyou-ledger', exportedAt: new Date().toISOString() });
    return JSON.stringify(data, null, 2);
  }

  function csvEscape(v) {
    const s = String(v == null ? '' : v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function exportCSV(ledgerId) {
    load();
    const ledger = state.ledgers.find(function (l) { return l.id === ledgerId; });
    const catMap = {};
    state.categories.forEach(function (c) { catMap[c.id] = c; });
    const recs = state.records.filter(function (r) { return r.ledgerId === ledgerId; })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt - b.createdAt; });
    const lines = ['日期,类型,分类,金额(元),备注,账本'];
    recs.forEach(function (r) {
      const c = catMap[r.categoryId];
      lines.push([
        r.date,
        r.type === 'expense' ? '支出' : '收入',
        c ? c.name : '其他',
        (r.amountCents / 100).toFixed(2),
        r.note || '',
        ledger ? ledger.name : ''
      ].map(csvEscape).join(','));
    });
    return '\uFEFF' + lines.join('\r\n') + '\r\n';
  }

  function inspectImport(data) {
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (e) { throw new Error('文件不是有效的 JSON'); }
    }
    if (!data || typeof data !== 'object' || !Array.isArray(data.records) || !Array.isArray(data.ledgers)) {
      throw new Error('这不是小柚记账的备份文件');
    }
    const n = normalizeLoaded(data);
    return {
      ledgers: n.ledgers.length,
      records: n.records.length,
      categories: n.categories.length,
      trash: n.trash.length,
      exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : null
    };
  }

  function importData(data, mode) {
    load();
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (e) { throw new Error('文件不是有效的 JSON'); }
    }
    if (!data || typeof data !== 'object' || !Array.isArray(data.records) || !Array.isArray(data.ledgers)) {
      throw new Error('这不是小柚记账的备份文件');
    }
    if (mode === 'replace') {
      const s = normalizeLoaded(data);
      state = s;
      save();
      return { mode: 'replace', records: state.records.length, ledgers: state.ledgers.length };
    }

    const incoming = normalizeLoaded(data);
    let addedLedgers = 0, addedCats = 0, addedRecords = 0;

    const ledgerIdMap = {};
    incoming.ledgers.forEach(function (l) {
      if (state.ledgers.some(function (x) { return x.id === l.id; })) { ledgerIdMap[l.id] = l.id; return; }
      const sameName = state.ledgers.find(function (x) { return x.name === l.name; });
      if (sameName) { ledgerIdMap[l.id] = sameName.id; return; }
      state.ledgers.push(l);
      ledgerIdMap[l.id] = l.id;
      addedLedgers++;
    });

    const catIdMap = {};
    const incomingCats = incoming.categories;
    incomingCats.forEach(function (c) {
      if (state.categories.some(function (x) { return x.id === c.id; })) { catIdMap[c.id] = c.id; return; }
      const same = state.categories.find(function (x) { return x.type === c.type && x.name === c.name; });
      if (same) { catIdMap[c.id] = same.id; return; }
      // 插入到「其他」之前，保持列表整齐
      const oIdx = state.categories.findIndex(function (x) { return x.id === otherId(c.type); });
      if (oIdx >= 0) state.categories.splice(oIdx, 0, c); else state.categories.push(c);
      catIdMap[c.id] = c.id;
      addedCats++;
    });

    const existingRecIds = {};
    state.records.forEach(function (r) { existingRecIds[r.id] = true; });
    incoming.records.forEach(function (r) {
      if (existingRecIds[r.id]) return;
      const rec = Object.assign({}, r);
      rec.ledgerId = ledgerIdMap[r.ledgerId] || state.ledgers[0].id;
      rec.categoryId = catIdMap[r.categoryId] || otherId(r.type);
      const cat = state.categories.find(function (c) { return c.id === rec.categoryId; });
      if (!cat || cat.type !== rec.type) rec.categoryId = otherId(rec.type);
      state.records.push(rec);
      existingRecIds[rec.id] = true;
      addedRecords++;
    });

    Object.keys(incoming.budgets || {}).forEach(function (lid) {
      const b = incoming.budgets[lid];
      const mapped = ledgerIdMap[lid] || lid;
      if (state.budgets[mapped]) return;
      const nb = { totalCents: b.totalCents || 0, categories: {} };
      Object.keys(b.categories || {}).forEach(function (cid) {
        const m = catIdMap[cid] || cid;
        if (state.categories.some(function (c) { return c.id === m && c.type === 'expense'; })) nb.categories[m] = b.categories[cid];
      });
      if (nb.totalCents > 0 || Object.keys(nb.categories).length) state.budgets[mapped] = nb;
    });

    const trashKeys = {};
    state.trash.forEach(function (t) { trashKeys[t.record.id + '@' + t.deletedAt] = true; });
    (incoming.trash || []).forEach(function (t) {
      const key = t.record.id + '@' + t.deletedAt;
      if (trashKeys[key] || existingRecIds[t.record.id]) return;
      const rec = Object.assign({}, t.record);
      rec.ledgerId = ledgerIdMap[rec.ledgerId] || state.ledgers[0].id;
      rec.categoryId = catIdMap[rec.categoryId] || otherId(rec.type);
      const cat = state.categories.find(function (c) { return c.id === rec.categoryId; });
      if (!cat || cat.type !== rec.type) rec.categoryId = otherId(rec.type);
      state.trash.push({ record: rec, deletedAt: t.deletedAt });
      trashKeys[key] = true;
    });

    save();
    return { mode: 'merge', addedLedgers: addedLedgers, addedCats: addedCats, addedRecords: addedRecords };
  }

  function resetAll() {
    state = defaultState();
    save();
  }

  function storageUsageBytes() {
    load();
    const str = JSON.stringify(state);
    try { if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str).length; } catch (e) { /* ignore */ }
    return str.length * 2;
  }

  function getState() { return load(); }

  return {
    STORAGE_KEY: STORAGE_KEY,
    LEDGER_PRESETS: LEDGER_PRESETS,
    CATEGORY_COLORS: CATEGORY_COLORS,
    EMOJIS: EMOJIS,
    // 工具
    todayStr: todayStr,
    currentMonth: currentMonth,
    addMonths: addMonths,
    daysInMonth: daysInMonth,
    isValidDate: isValidDate,
    // 状态
    getState: getState,
    resetAll: resetAll,
    // 账本
    getLedgers: getLedgers,
    getLedgerById: getLedgerById,
    getCurrentLedger: getCurrentLedger,
    setCurrentLedger: setCurrentLedger,
    addLedger: addLedger,
    updateLedger: updateLedger,
    deleteLedger: deleteLedger,
    // 分类
    getCategories: getCategories,
    getCategoryById: getCategoryById,
    addCategory: addCategory,
    updateCategory: updateCategory,
    deleteCategory: deleteCategory,
    // 账单
    addRecord: addRecord,
    updateRecord: updateRecord,
    deleteRecord: deleteRecord,
    getRecords: getRecords,
    getTrash: getTrash,
    restoreRecord: restoreRecord,
    purgeTrash: purgeTrash,
    emptyTrash: emptyTrash,
    // 统计
    getMonthSummary: getMonthSummary,
    getDailyTotals: getDailyTotals,
    getCategoryStats: getCategoryStats,
    getTrend: getTrend,
    getOverallStats: getOverallStats,
    // 预算
    getBudget: getBudget,
    setBudget: setBudget,
    // 设置
    getSettings: getSettings,
    setSetting: setSetting,
    getLastCategory: getLastCategory,
    setLastCategory: setLastCategory,
    // 导入导出
    exportJSON: exportJSON,
    exportCSV: exportCSV,
    inspectImport: inspectImport,
    importData: importData,
    storageUsageBytes: storageUsageBytes,
    // 测试辅助
    _setStorage: _setStorage
  };
});
