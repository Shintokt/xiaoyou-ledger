/*
 * 数据层单元测试：node --test tests/store.test.js
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const Store = require('../js/store.js');

function makeStorage() {
  const data = {};
  return {
    data,
    getItem(k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
    setItem(k, v) { data[k] = String(v); },
    removeItem(k) { delete data[k]; }
  };
}

function fresh() {
  const s = makeStorage();
  Store._setStorage(s);
  return s;
}

test('默认状态：1 个账本，16 个支出分类 + 7 个收入分类', () => {
  fresh();
  const st = Store.getState();
  assert.equal(st.ledgers.length, 1);
  assert.equal(st.categories.filter(c => c.type === 'expense').length, 16);
  assert.equal(st.categories.filter(c => c.type === 'income').length, 7);
  assert.equal(st.currentLedgerId, 'ld_default');
  assert.equal(Store.getCurrentLedger().name, '个人生活');
});

test('记账、按月汇总、分类统计', () => {
  fresh();
  const lid = Store.getCurrentLedger().id;
  const m = Store.currentMonth();
  const date = Store.todayStr();

  Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 2550, categoryId: 'exp_food', note: '午饭', date });
  Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 1000, categoryId: 'exp_food', note: '早饭', date });
  Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 300, categoryId: 'exp_transport', note: '地铁', date });
  Store.addRecord({ ledgerId: lid, type: 'income', amountCents: 500000, categoryId: 'inc_salary', note: '工资', date });

  const sum = Store.getMonthSummary(lid, m);
  assert.equal(sum.expenseCents, 3850);
  assert.equal(sum.incomeCents, 500000);
  assert.equal(sum.balanceCents, 496150);
  assert.equal(sum.count, 4);

  const stats = Store.getCategoryStats(lid, m, 'expense');
  assert.equal(stats.totalCents, 3850);
  assert.equal(stats.items.length, 2);
  assert.equal(stats.items[0].categoryId, 'exp_food');
  assert.equal(stats.items[0].amountCents, 3550);
  assert.equal(stats.items[0].count, 2);
  assert.ok(Math.abs(stats.items[0].pct - (3550 / 3850 * 100)) < 0.001);

  // 下个月没有数据
  const next = Store.addMonths(m, 1);
  assert.equal(Store.getMonthSummary(lid, next).expenseCents, 0);
});

test('搜索、类型筛选、排序', () => {
  fresh();
  const lid = Store.getCurrentLedger().id;
  const m = Store.currentMonth();
  const date = Store.todayStr();
  Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 1200, categoryId: 'exp_food', note: '奶茶', date });
  Store.addRecord({ ledgerId: lid, type: 'income', amountCents: 5000, categoryId: 'inc_redpacket', note: '红包', date });
  Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 800, categoryId: 'exp_transport', note: '', date });
  Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 990, categoryId: 'exp_food', note: '咖啡', date: '2026-01-15' });

  assert.equal(Store.getRecords(lid, { month: m, q: '奶茶' }).length, 1);
  assert.equal(Store.getRecords(lid, { month: m, q: '餐饮' }).length, 1);
  assert.equal(Store.getRecords(lid, { q: '餐饮' }).length, 2);
  assert.equal(Store.getRecords(lid, { month: m, q: '12.00' }).length, 1);
  assert.equal(Store.getRecords(lid, { month: m, type: 'income' }).length, 1);
  assert.equal(Store.getRecords(lid).length, 4);
  // 跨月记录只出现在对应月份
  assert.equal(Store.getRecords(lid, { month: '2026-01' }).length, 1);
});

test('编辑账单、删除进回收站、恢复、彻底删除', () => {
  fresh();
  const lid = Store.getCurrentLedger().id;
  const date = Store.todayStr();
  const rec = Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 2000, categoryId: 'exp_food', note: 'a', date });
  const upd = Store.updateRecord(rec.id, { amountCents: 3500, note: '改过了', categoryId: 'exp_shopping' });
  assert.equal(upd.amountCents, 3500);
  assert.equal(upd.note, '改过了');
  assert.equal(upd.categoryId, 'exp_shopping');

  // 类型改为收入但不改分类 -> 自动归到收入「其他」
  const upd2 = Store.updateRecord(rec.id, { type: 'income' });
  assert.equal(upd2.categoryId, 'inc_other');

  Store.deleteRecord(rec.id);
  assert.equal(Store.getRecords(lid).length, 0);
  assert.equal(Store.getTrash().length, 1);

  const restored = Store.restoreRecord(rec.id);
  assert.equal(restored.id, rec.id);
  assert.equal(Store.getRecords(lid).length, 1);
  assert.equal(Store.getTrash().length, 0);

  Store.deleteRecord(rec.id);
  Store.purgeTrash(rec.id);
  assert.equal(Store.getTrash().length, 0);
  assert.equal(Store.getRecords(lid).length, 0);
});

test('非法输入会抛出明确错误', () => {
  fresh();
  const lid = Store.getCurrentLedger().id;
  assert.throws(() => Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 0, categoryId: 'exp_food' }), /金额/);
  assert.throws(() => Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: -5, categoryId: 'exp_food' }), /金额/);
  assert.throws(() => Store.addLedger({ name: '   ' }), /名称/);
  assert.throws(() => Store.addCategory({ type: 'expense', name: '餐饮' }), /同名/);
  assert.throws(() => Store.deleteCategory('exp_other'), /保留分类/);
  assert.throws(() => Store.deleteLedger(lid), /至少保留一个账本/);
});

test('预算：保存、读取、清除', () => {
  fresh();
  const lid = Store.getCurrentLedger().id;
  assert.deepEqual(Store.getBudget(lid), { totalCents: 0, categories: {} });
  Store.setBudget(lid, { totalCents: 300000, categories: { exp_food: 100000, exp_transport: 0, bad_id: 500 } });
  const b = Store.getBudget(lid);
  assert.equal(b.totalCents, 300000);
  assert.equal(b.categories.exp_food, 100000);
  assert.equal(b.categories.exp_transport, undefined);
  assert.equal(b.categories.bad_id, undefined);
  Store.setBudget(lid, { totalCents: 0, categories: {} });
  assert.deepEqual(Store.getBudget(lid), { totalCents: 0, categories: {} });
});

test('多账本：新建、切换、更新、删除', () => {
  fresh();
  const l2 = Store.addLedger({ name: '旅行', icon: '✈️' });
  assert.equal(Store.getLedgers().length, 2);
  Store.setCurrentLedger(l2.id);
  assert.equal(Store.getCurrentLedger().name, '旅行');
  assert.throws(() => Store.addLedger({ name: '旅行' }), /同名/);
  Store.updateLedger(l2.id, { name: '日本旅行', icon: '🗾' });
  assert.equal(Store.getLedgerById(l2.id).name, '日本旅行');

  const date = Store.todayStr();
  Store.addRecord({ ledgerId: l2.id, type: 'expense', amountCents: 1000, categoryId: 'exp_food', date });
  Store.addRecord({ ledgerId: 'ld_default', type: 'expense', amountCents: 2000, categoryId: 'exp_food', date });
  // 账本间数据隔离
  assert.equal(Store.getMonthSummary(l2.id, Store.currentMonth()).expenseCents, 1000);
  assert.equal(Store.getMonthSummary('ld_default', Store.currentMonth()).expenseCents, 2000);

  Store.setBudget(l2.id, { totalCents: 50000, categories: {} });
  Store.deleteLedger(l2.id);
  assert.equal(Store.getLedgers().length, 1);
  assert.equal(Store.getCurrentLedger().id, 'ld_default');
  assert.equal(Store.getRecords(l2.id).length, 0);
  assert.deepEqual(Store.getBudget(l2.id), { totalCents: 0, categories: {} });
});

test('分类：新增、编辑、删除后账单归到「其他」', () => {
  fresh();
  const lid = Store.getCurrentLedger().id;
  const cat = Store.addCategory({ type: 'expense', name: '奶茶', icon: '🥤', color: '#4FC3F7' });
  assert.ok(cat.id);
  // 新分类插入在「其他」之前
  const exp = Store.getCategories('expense');
  assert.equal(exp[exp.length - 1].id, 'exp_other');
  assert.equal(exp[exp.length - 2].id, cat.id);

  const date = Store.todayStr();
  Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 1800, categoryId: cat.id, date });
  Store.setBudget(lid, { totalCents: 0, categories: { [cat.id]: 10000 } });
  const moved = Store.deleteCategory(cat.id);
  assert.equal(moved, 1);
  const recs = Store.getRecords(lid);
  assert.equal(recs[0].categoryId, 'exp_other');
  assert.equal(Store.getBudget(lid).categories[cat.id], undefined);

  Store.updateCategory('exp_food', { name: '干饭', icon: '🍜', color: '#FF8A65' });
  assert.equal(Store.getCategoryById('exp_food').name, '干饭');
});

test('趋势统计（近 6 个月）', () => {
  fresh();
  const lid = Store.getCurrentLedger().id;
  const m = Store.currentMonth();
  const m1 = Store.addMonths(m, -1);
  const m2 = Store.addMonths(m, -2);
  Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 10000, categoryId: 'exp_food', date: m + '-01' });
  Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 20000, categoryId: 'exp_food', date: m1 + '-15' });
  Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 5000, categoryId: 'exp_food', date: m2 + '-15' });
  const trend = Store.getTrend(lid, m, 6, 'expense');
  assert.equal(trend.length, 6);
  assert.equal(trend[5].month, m);
  assert.equal(trend[5].amountCents, 10000);
  assert.equal(trend[4].month, m1);
  assert.equal(trend[4].amountCents, 20000);
  assert.equal(trend[3].amountCents, 5000);
  assert.equal(trend[0].amountCents, 0);
});

test('按天合计（日历视图数据源）', () => {
  fresh();
  const lid = Store.getCurrentLedger().id;
  const m = Store.currentMonth();
  Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 1250, categoryId: 'exp_food', date: m + '-05' });
  Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 750, categoryId: 'exp_transport', date: m + '-05' });
  Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 3000, categoryId: 'exp_food', date: m + '-20' });
  Store.addRecord({ ledgerId: lid, type: 'income', amountCents: 500000, categoryId: 'inc_salary', date: m + '-05' });
  Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 999, categoryId: 'exp_food', date: Store.addMonths(m, -1) + '-05' });

  const exp = Store.getDailyTotals(lid, m, 'expense');
  assert.deepEqual(exp, { 5: 2000, 20: 3000 });
  const inc = Store.getDailyTotals(lid, m, 'income');
  assert.deepEqual(inc, { 5: 500000 });
  const all = Store.getDailyTotals(lid, m);
  assert.deepEqual(all, { 5: 502000, 20: 3000 });
  assert.deepEqual(Store.getDailyTotals(lid, '2030-01', 'expense'), {});
});

test('JSON 导出 / 导入：合并与覆盖', () => {
  fresh();
  const lid = Store.getCurrentLedger().id;
  const date = Store.todayStr();
  Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 1200, categoryId: 'exp_food', note: '备份里的一笔', date });
  Store.addLedger({ name: '旅行', icon: '✈️' });
  Store.setBudget(lid, { totalCents: 200000, categories: { exp_food: 50000 } });
  const json = Store.exportJSON();
  const parsed = JSON.parse(json);
  assert.equal(parsed.app, 'xiaoyou-ledger');
  assert.equal(parsed.records.length, 1);

  // 合并：本地新增一条后再导入，只补充备份里多的那一条
  const lidNow = Store.getCurrentLedger().id;
  Store.addRecord({ ledgerId: lidNow, type: 'expense', amountCents: 800, categoryId: 'exp_transport', note: '本地新增', date });
  const res = Store.importData(json, 'merge');
  assert.equal(res.addedRecords, 0); // 备份里那条本地已有（同 id）
  assert.equal(res.addedLedgers, 0);
  assert.equal(Store.getRecords(lid).length, 2);

  // 导入到一台"新设备"
  fresh();
  const res2 = Store.importData(json, 'replace');
  assert.equal(res2.records, 1);
  assert.equal(res2.ledgers, 2);
  assert.equal(Store.getRecords(lid)[0].note, '备份里的一笔');
  assert.equal(Store.getBudget(lid).totalCents, 200000);
  assert.equal(Store.getLedgers().length, 2);

  // 合并到新设备
  fresh();
  const res3 = Store.importData(json, 'merge');
  assert.equal(res3.addedRecords, 1);
  assert.equal(res3.addedLedgers, 1);
  assert.equal(Store.getRecords(lid).length, 1);
  assert.equal(Store.getBudget(lid).totalCents, 200000);

  // 非法文件
  assert.throws(() => Store.importData('not json', 'merge'), /JSON/);
  assert.throws(() => Store.importData('{"foo":1}', 'merge'), /备份文件/);
});

test('CSV 导出：BOM、表头、转义', () => {
  fresh();
  const lid = Store.getCurrentLedger().id;
  const date = Store.todayStr();
  Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 1234, categoryId: 'exp_food', note: '带,逗号 "引号"', date });
  Store.addRecord({ ledgerId: lid, type: 'income', amountCents: 5000, categoryId: 'inc_salary', note: '', date });
  const csv = Store.exportCSV(lid);
  assert.equal(csv.charCodeAt(0), 0xFEFF);
  assert.ok(csv.includes('日期,类型,分类,金额(元),备注,账本'));
  assert.ok(csv.includes('"带,逗号 ""引号"""'));
  assert.ok(csv.includes(',12.34,'));
  assert.ok(csv.includes(',50.00,'));
});

test('本地存储损坏时能兜底恢复', () => {
  const s = makeStorage();
  s.setItem(Store.STORAGE_KEY, '{broken json');
  Store._setStorage(s);
  assert.equal(Store.getLedgers().length, 1);
  assert.equal(Store.getRecords('ld_default').length, 0);
});

test('持久化：重新加载后数据还在', () => {
  const s = fresh();
  const lid = Store.getCurrentLedger().id;
  Store.addRecord({ ledgerId: lid, type: 'expense', amountCents: 4200, categoryId: 'exp_food', note: '保存测试', date: Store.todayStr() });
  // 模拟重新打开：清空内存中的 state，从 storage 重新读取
  const saved = s.data[Store.STORAGE_KEY];
  assert.ok(saved && saved.length > 20);
  Store._setStorage(s);
  const recs = Store.getRecords(lid);
  assert.equal(recs.length, 1);
  assert.equal(recs[0].amountCents, 4200);
  assert.equal(recs[0].note, '保存测试');
});
