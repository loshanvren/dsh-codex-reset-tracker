import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
const fixture = JSON.parse(readFileSync(new URL('./fixtures/status-pending.json', import.meta.url)));
const now = Date.parse('2026-10-22T10:11:53.095Z');

function client(shared = {}) {
  const window = new EventTarget();
  const document = new EventTarget();
  document.body = {};
  document.visibilityState = 'visible';
  const intervals = new Map();
  const timeouts = new Map();
  let clock = now;
  let api;
  let moduleId;
  let requests = [];
  let response = fixture;
  let dockOpen = false;
  const storageAccesses = [];
  const storage = shared.storage || new Map();
  const notifications = shared.notifications || [];
  const permission = shared.permission || { current: 'granted', requests: 0 };
  window.localStorage = {
    getItem(key) {
      storageAccesses.push(['read', key]);
      if (shared.storageBlocked) throw new Error('storage blocked');
      return storage.has(key) ? storage.get(key) : null;
    },
    setItem(key, value) {
      storageAccesses.push(['write', key]);
      if (shared.storageBlocked) throw new Error('storage blocked');
      storage.set(key, String(value));
    },
  };
  class NotificationStub {
    static get permission() { return permission.current; }
    static requestPermission() {
      permission.requests += 1;
      return Promise.resolve(permission.current);
    }
    constructor(title, options) { notifications.push({ title, options }); }
    close() {}
  }
  const react = {
    createElement: (tag, props, ...children) => ({ tag, props, children: children.flat(Infinity) }),
    useState: (initial) => initial === false
      ? [dockOpen, (open) => { dockOpen = open; }]
      : [typeof initial === 'function' ? initial() : initial, () => {}],
    useEffect() {},
    useLayoutEffect() {},
    useMemo: (fn) => fn(),
    useCallback: (fn) => fn,
    useRef: (current) => ({ current }),
    useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
  };
  window.__ModuleLoader__ = { load(module) {
    moduleId = module.id;
    // The real DSH client loader exposes react-dom like the host bundle does;
    // stub createPortal as a plain wrapper node so tree traversal stays uniform.
    api = module.factory((name) => name === 'react-dom'
      ? { createPortal: (children, container) => ({ tag: 'div', props: { 'data-dcr-portal': '', container }, children: [children] }) }
      : react);
  } };
  class Clock extends Date { static now() { return clock; } }
  const globals = {
    window, document, URL, Intl, Date: Clock, AbortController,
    setInterval(fn, ms) { intervals.set(fn, ms); return fn; },
    clearInterval(id) { intervals.delete(id); },
    setTimeout(fn, ms) { timeouts.set(fn, ms); return fn; },
    clearTimeout(id) { timeouts.delete(id); },
    fetch: async (url, options) => {
      requests.push({ url: String(url), options });
      if (typeof response === 'function') return response(url, options);
      return { ok: true, headers: new Headers(), json: async () => response };
    },
  };
  if (!shared.withoutNotificationApi) globals.Notification = NotificationStub;
  if (shared.locks) globals.navigator = { locks: shared.locks };
  const context = vm.createContext(globals);
  const instrumented = source.replace('return { name, inject, apply };', `return { name, inject, apply,
    ResetSummary, ResetHistory, SourcePost, postSource, scopeDetails, dockSignal, eventLabel, PROVIDERS, chooseSource, selectedSource, postTextParts, selectedPostPart, resetHappenedToday, reportedVerdict: typeof reportedVerdict === "function" ? reportedVerdict : undefined, resetCompletionTime,
    makeT, NoticePermissionControl, todayCompletionKeys, todayCompletionEvents, todayCompletionCoverage,
    resetTypeOf, resetTypeLabelKey, completedTypeLabelKeys, resetNoticeTypeLabel, resetScopeLabel,
    feeds, ...feeds.codex, ResetRadarDock, en, zh };`);
  vm.runInContext(instrumented, context);
  return {
    api, moduleId, window, document, intervals, timeouts, requests, storageAccesses,
    notifications, permission, storage,
    renderDock(localeId = 'zh-CN') {
      const dictionary = localeId.startsWith('zh') ? api.zh : api.en;
      const locale = { subscribe: () => () => {}, getSnapshot: () => localeId };
      const render = (node) => {
        if (node == null || typeof node !== 'object') return node;
        if (typeof node.tag === 'function') return render(node.tag(node.props || {}));
        return { ...node, children: (node.children || []).map(render) };
      };
      return render(api.ResetRadarDock({ locale, t: (key) => dictionary[key] }));
    },
    advance(ms) { clock += ms; },
    respond(value) { response = value; },
  };
}
const t = (key) => key;
const textOf = (node) => node == null ? '' : typeof node === 'object'
  ? (node.children || []).map(textOf).join(' ') : String(node);
const summaryText = (node) => [node.props?.['aria-label'], textOf(node)].filter(Boolean).join(' ');
const flush = () => new Promise((resolve) => setImmediate(resolve));
const descendants = (node) => {
  if (node == null || typeof node !== 'object') return [];
  if (typeof node.tag === 'function') return descendants(node.tag(node.props || {}));
  return [node, ...(node.children || []).flatMap(descendants)];
};
// Full-width dock. Narrow labels are exercised inside the host.
const visibleText = (node) => node == null ? '' : typeof node !== 'object' ? String(node)
  : node.props?.['aria-hidden'] || ['dcr-dock-short', 'dcr-dock-initial'].includes(node.props?.className)
    ? '' : (node.children || []).map(visibleText).join('');
const dockButton = (tree) => descendants(tree).find((node) => node.props?.className === 'dcr-dock-button');
const probabilityNode = (button) => descendants(button).find((node) => node.props?.className === 'dcr-chip-probability');
const completedToday = () => {
  const value = structuredClone(fixture);
  value.data.latestGlobal.completedAt = '2026-10-22T09:30:00Z';
  return value;
};

test('installation identity includes tracker in manifest, lockfile, loader and patch', () => {
  const name = 'dsh-codex-reset-tracker';
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
  const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url)));
  assert.equal(pkg.name, name);
  assert.equal(lock.name, name);
  assert.equal(lock.packages[''].name, name);
  assert.equal(client().moduleId, name);
  assert.match(readFileSync(new URL('../cordis.patch.yml', import.meta.url), 'utf8'), /name: 'dsh-codex-reset-tracker'/);
});

test('the dock opens its fixed dialog in a portal attached to the body', () => {
  const c = client();
  const closed = c.renderDock();
  assert.equal(descendants(closed).some((node) => node.props?.role === 'dialog'), false);
  dockButton(closed).props.onClick();
  const open = c.renderDock();
  const portal = descendants(open).find((node) => node.props?.['data-dcr-portal'] === '');
  assert.equal(portal?.props.container, c.document.body);
  const dialog = descendants(portal).find((node) => node.props?.role === 'dialog');
  assert.equal(dialog?.props.id, dockButton(open).props['aria-controls']);
});

test('dock displays high-confidence forecasts in either language without adding Yes', async () => {
  const c = client();
  await c.api.ensureStatus('zh-CN', false);
  for (const [localeId, label, accessibleName] of [
    ['zh-CN', 'Codex ≥86%', 'Codex 重置追踪状态'],
    ['en', 'Codex ≥86%', 'Codex reset status'],
  ]) {
    const button = dockButton(c.renderDock(localeId));
    assert.equal(visibleText(button), label);
    assert.ok(button.props['aria-description'].startsWith(accessibleName));
    assert.ok(button.props['aria-description'].includes('≥86%'));
    assert.equal(descendants(button).find(n => n.props?.['data-reset-type'])?.props['data-reset-type'], 'global');
    assert.ok(button.props.title.startsWith(accessibleName));
    assert.equal(visibleText(probabilityNode(button)), '≥86%');
  }
});

test('dock uses a distinct accessible icon for each type without repeating its name', async () => {
  const c = client();
  for (const [resetType, label] of [
    ['banked', 'banked'],
    ['global_and_banked', 'global_and_banked'],
    ['mystery', 'unknown'],
  ]) {
    const value = structuredClone(fixture);
    value.data.nextScheduled.resetType = resetType;
    c.respond(value);
    await c.api.ensureStatus('zh-CN', true);
    const button = dockButton(c.renderDock());
    assert.equal(visibleText(button), 'Codex ≥86%', resetType);
    const mark = descendants(button).find(n => n.props?.['data-reset-type']);
    assert.equal(mark.props['data-reset-type'], label);
    assert.equal(mark.props['aria-label'], c.api.zh[c.api.resetTypeLabelKey(label)]);
  }
});

test('dock uses the displayed rounded probability for the inclusive 80% threshold', async () => {
  const c = client();
  for (const [confidence, expected] of [
    [0.79, 'Codex 已排期'],
    [0.794, 'Codex 已排期'],
    [0.795, 'Codex ≥80%'],
    [0.8, 'Codex ≥80%'],
    [0.93, 'Codex ≥93%'],
    [1, 'Codex 100%'],
  ]) {
    const value = structuredClone(fixture);
    value.data.nextScheduled.confidence = confidence;
    c.respond(value);
    await c.api.ensureStatus('zh-CN', true);
    assert.equal(visibleText(dockButton(c.renderDock())), expected);
  }
});

test('dock falls back for missing probability, invalid schedules and completed-today priority', async () => {
  const c = client();
  assert.equal(dockButton(c.renderDock()).props['data-signal'], 'loading');
  const changes = [
    (data) => { data.nextScheduled.confidence = null; },
    (data) => { data.nextScheduled = null; },
    (data) => { data.nextScheduled.scheduleState = 'elapsed'; },
    (data) => { data.nextScheduled.scheduleState = 'fulfilled'; },
    (data) => { data.nextScheduled.effectiveAt = '2026-10-21T00:00:00Z'; data.nextScheduled.scheduleWindow = null; },
    (data) => { data.latestGlobal.completedAt = '2026-10-22T09:00:00Z'; },
    (data) => { data.nextScheduled.confidence = 1.1; },
  ];
  const states = ['已排期', '暂无排期', '暂无排期', '暂无排期', '暂无排期', '已重置', '已排期'];
  for (const [index, change] of changes.entries()) {
    const value = structuredClone(fixture);
    change(value.data);
    c.respond(value);
    await c.api.ensureStatus('zh-CN', true);
    const button = dockButton(c.renderDock());
    assert.equal(visibleText(button), 'Codex ' + states[index]);
    assert.equal(probabilityNode(button), undefined);
  }
});

test('background refresh keeps the probability until the updated snapshot arrives', async () => {
  const c = client();
  await c.api.ensureStatus('zh-CN', true);
  const release = c.api.retainStatusPolling('zh-CN');
  const labels = [];
  const unsubscribe = c.api.statusStore.subscribe(() => labels.push(visibleText(dockButton(c.renderDock()))));
  const updated = structuredClone(fixture);
  updated.data.nextScheduled.confidence = 0.93;
  let finish;
  c.respond(() => new Promise((resolve) => {
    finish = () => resolve({ ok: true, headers: new Headers(), json: async () => updated });
  }));
  c.advance(10 * 60 * 1000);
  for (const poll of c.intervals.keys()) poll();
  const pending = c.api.ensureStatus('zh-CN', false);
  assert.equal(c.api.statusStore.getSnapshot().phase, 'refreshing');
  assert.equal(visibleText(dockButton(c.renderDock())), 'Codex ≥86%');
  finish();
  await pending;
  unsubscribe();
  release();
  assert.deepEqual(labels, ['Codex ≥86%', 'Codex ≥93%']);
});

test('failed refresh hides the dock probability until retry succeeds with a valid forecast', async () => {
  const c = client();
  const initial = structuredClone(fixture);
  initial.data.nextScheduled.confidence = 0.93;
  c.respond(initial);
  await c.api.ensureStatus('zh-CN', true);
  const labels = [];
  const unsubscribe = c.api.statusStore.subscribe(() => labels.push(visibleText(dockButton(c.renderDock()))));
  c.respond(() => { throw new Error('offline'); });
  await c.api.ensureStatus('zh-CN', true);
  assert.equal(c.api.statusStore.getSnapshot().phase, 'error');
  assert.equal(c.api.statusStore.getSnapshot().entry.data.nextScheduled.confidence, 0.93);
  const updated = structuredClone(fixture);
  updated.data.nextScheduled.confidence = 0.99;
  let finish;
  c.respond(() => new Promise((resolve) => {
    finish = () => resolve({ ok: true, headers: new Headers(), json: async () => updated });
  }));
  const pending = c.api.ensureStatus('zh-CN', true);
  finish();
  await pending;
  unsubscribe();
  assert.deepEqual(labels, [
    'Codex ≥93%', 'Codex 加载失败', 'Codex 加载失败', 'Codex ≥99%',
  ]);
});

test('failed refresh explicitly labels the affected provider', async () => {
  const c = client();
  c.respond(() => { throw new Error('offline'); });
  await c.api.ensureStatus('zh-CN', true);
  assert.equal(visibleText(dockButton(c.renderDock())), 'Codex 加载失败');
  c.respond(fixture);
  await c.api.ensureStatus('zh-CN', true);
  c.respond(() => { throw new Error('offline'); });
  await c.api.ensureStatus('zh-CN', true);
  c.advance(8 * 60 * 60 * 1000);
  assert.equal(visibleText(dockButton(c.renderDock())), 'Codex 加载失败');
});

test('closed dock rechecks expired schedules with the current render time', async () => {
  const c = client();
  await c.api.ensureStatus('zh-CN', true);
  assert.equal(visibleText(dockButton(c.renderDock())), 'Codex ≥86%');
  c.advance(8 * 60 * 60 * 1000);
  assert.equal(visibleText(dockButton(c.renderDock())), 'Codex 暂无排期');
});

test('loading and receiving new reset signals never reads or writes unread storage', async () => {
  const c = client();
  await c.api.ensureStatus('zh-CN', true);
  const value = structuredClone(fixture);
  value.data.nextScheduled.id = 'new-announcement';
  c.respond(value);
  await c.api.ensureStatus('zh-CN', true);
  assert.equal(c.storageAccesses.some(([, key]) => /unread/i.test(key)), false);
  const button = dockButton(c.renderDock());
  assert.equal(button.props['aria-description'], 'Codex 重置追踪状态 · 预计重置 · 全体重置 · 明天 02:00 · ≥86%');
  assert.equal(button.props.title, button.props['aria-description']);
  assert.equal(descendants(button).some((node) => node.props?.className === 'dcr-unread-dot'), false);
});

test('reset completion raises one system notification and never repeats it on later polls', async () => {
  const c = client();
  await c.api.ensureStatus('zh-CN', true);
  assert.deepEqual(c.notifications, []);
  c.respond(completedToday());
  await c.api.ensureStatus('zh-CN', true);
  assert.equal(c.notifications.length, 1);
  assert.equal(c.notifications[0].title, 'Codex 已经重置（全体重置）');
  c.advance(10 * 60 * 1000);
  await c.api.ensureStatus('zh-CN', true);
  assert.equal(c.notifications.length, 1);
});

test('reset notification uses the active language and survives a page reload', async () => {
  const shared = { storage: new Map(), permission: { current: 'granted', requests: 0 } };
  const first = client(shared);
  await first.api.ensureStatus('en', true);
  first.respond(completedToday());
  await first.api.ensureStatus('en', true);
  assert.deepEqual(first.notifications.map((notice) => notice.title), ['Codex has reset (Global reset)']);
  const reloaded = client({ ...shared, notifications: first.notifications });
  reloaded.respond(completedToday());
  await reloaded.api.ensureStatus('en', true);
  assert.equal(first.notifications.length, 1);
});

test('reset notification reports a completion that landed while the page was closed', async () => {
  const shared = { storage: new Map(), permission: { current: 'granted', requests: 0 } };
  await client(shared).api.ensureStatus('zh-CN', true);
  const reopened = client(shared);
  reopened.respond(completedToday());
  await reopened.api.ensureStatus('zh-CN', true);
  assert.deepEqual(reopened.notifications.map((notice) => notice.title), ['Codex 已经重置（全体重置）']);
});

test('reset notification stays silent without browser permission', async () => {
  const c = client({ permission: { current: 'default', requests: 0 } });
  await c.api.ensureStatus('zh-CN', true);
  c.respond(completedToday());
  await c.api.ensureStatus('zh-CN', true);
  assert.deepEqual(c.notifications, []);
});

test('reset notification dedupes in memory when storage is blocked', async () => {
  const c = client({ storageBlocked: true });
  await c.api.ensureStatus('zh-CN', true);
  c.respond(completedToday());
  await c.api.ensureStatus('zh-CN', true);
  await c.api.ensureStatus('zh-CN', true);
  assert.equal(c.notifications.length, 1);
});

test('the notification control asks for permission and states what is left to do', async () => {
  const permission = { current: 'default', requests: 0 };
  const c = client({ permission });
  const granted = [];
  const control = c.api.NoticePermissionControl({
    t: c.api.makeT(key => c.api.zh[key]), permission: 'default', onPermission: (value) => granted.push(value),
  });
  assert.equal(control.props['aria-label'], '开启 Codex 重置通知');
  control.props.onClick();
  await flush();
  assert.equal(permission.requests, 1);
  assert.deepEqual(granted, ['default']);
  for (const [state, label, disabled] of [
    ['granted', '开启 Codex 重置通知', false],
    ['denied', '系统通知已被阻止', true],
  ]) {
    const rendered = c.api.NoticePermissionControl({
      t: c.api.makeT(key => c.api.zh[key]), permission: state, onPermission: () => {},
    });
    assert.equal(rendered.props['aria-label'], label, state);
    assert.equal(visibleText(rendered), '', state);
    assert.equal(rendered.props.disabled, disabled, state);
  }
  assert.equal(c.api.NoticePermissionControl({ t: c.api.makeT(key => c.api.zh[key]), permission: 'unsupported' }), null);
  const withoutApi = client({ withoutNotificationApi: true });
  assert.equal(visibleText(withoutApi.api.NoticePermissionControl({ t: (key) => withoutApi.api.zh[key] })), '');
});

test('expanded schedule marks today and tomorrow by local calendar date', () => {
  const { api } = client();
  for (const [current, target, suffix] of [
    ['2026-10-22T10:11:53Z', '2026-10-22T12:00:00Z', '（今天）'],
    ['2026-10-22T10:11:53Z', '2026-10-22T16:01:00Z', '（明天）'],
    ['2026-10-22T10:11:53Z', '2026-10-23T16:01:00Z', ''],
    ['2026-12-31T15:59:00Z', '2026-12-31T16:01:00Z', '（明天）'],
  ]) {
    const data = structuredClone(fixture.data);
    data.nextScheduled.scheduleWindow = null;
    data.nextScheduled.effectiveAt = target;
    const tree = api.ResetSummary({ data, t: (key) => api.zh[key], localeId: 'zh-CN', now: Date.parse(current) });
    const time = descendants(tree).find((node) => node.tag === 'time' && node.props.dateTime === target);
    const marker = textOf(time).match(/今天|明天/)?.[0] || '';
    assert.equal(marker, suffix.replace(/[（）]/g, ''), `${current} → ${target}`);
  }
});

test('captured Day 17 forecast never reads as a completed reset', () => {
  const { api } = client();
  assert.equal(api.resetHappenedToday(fixture.data, now), false);
  const rendered = summaryText(api.ResetSummary({ data: fixture.data, t, localeId: 'zh-CN', now }));
  assert.match(rendered, /nextScheduleLabel/);
  assert.match(rendered, /≥86%/);
  assert.match(rendered, /todayQuestion todayNo/);
  assert.doesNotMatch(rendered, /todayYes/);
  assert.equal(api.reportedVerdict(fixture.data, now).percent, 86);
});

test('confirmed completion today switches to yes; an elapsed schedule never does', () => {
  const { api } = client();
  const data = structuredClone(fixture.data);
  data.latestGlobal.completedAt = '2026-10-22T09:00:00Z';
  assert.equal(api.resetHappenedToday(data, now), true);
  assert.match(summaryText(api.ResetSummary({ data, t, localeId: 'en', now })), /todayYes/);
  data.latestGlobal = null;
  data.latestBanked = null;
  data.nextScheduled.scheduleState = 'elapsed';
  assert.equal(api.resetHappenedToday(data, now), false);
});

test('completion is checked against browser local day, with invalid time fallback', () => {
  const { api } = client();
  const data = structuredClone(fixture.data);
  data.latestGlobal.completedAt = 'invalid';
  data.latestGlobal.effectiveAt = '2026-10-21T18:00:00Z';
  data.timeZone = 'America/Los_Angeles';
  assert.equal(api.resetHappenedToday(data, now), true);
  assert.equal(api.resetCompletionTime(data.latestGlobal).field, 'effectiveAt');
});

test('stale status refreshes when tab becomes visible or network returns; listeners clean up', async () => {
  const c = client();
  const release = c.api.retainStatusPolling('en');
  await flush();
  assert.equal(c.requests.length, 1);
  c.advance(61_000);
  c.document.visibilityState = 'hidden';
  c.document.dispatchEvent(new Event('visibilitychange'));
  await flush();
  assert.equal(c.requests.length, 1);
  c.document.visibilityState = 'visible';
  c.document.dispatchEvent(new Event('visibilitychange'));
  await flush();
  assert.equal(c.requests.length, 2);
  c.advance(61_000);
  c.window.dispatchEvent(new Event('online'));
  await flush();
  assert.equal(c.requests.length, 3);
  release();
  c.advance(61_000);
  c.window.dispatchEvent(new Event('online'));
  await flush();
  assert.equal(c.requests.length, 3);
  assert.equal(c.intervals.size, 0);
});

test('interactive freshness check fetches a new completion and coalesces repeated requests', async () => {
  const c = client();
  await c.api.ensureStatus('en', false);
  c.advance(61_000);
  const data = structuredClone(fixture);
  data.data.latestGlobal.completedAt = '2026-10-22T10:00:00Z';
  c.respond(data);
  await Promise.all([c.api.ensureStatus('en', false), c.api.ensureStatus('en', false)]);
  assert.equal(c.requests.length, 2);
  assert.equal(c.api.resetHappenedToday(c.api.statusStore.getSnapshot().entry.data, now), true);
  assert.equal(new URL(c.requests[0].url).searchParams.get('timeZone'), 'Asia/Shanghai');
  assert.equal(c.requests[0].options.cache, 'no-store');
});

test('429 cooldown prevents event/manual refresh from bypassing Retry-After', async () => {
  const c = client();
  c.respond(() => ({ ok: false, status: 429, headers: new Headers({ 'Retry-After': '120' }),
    json: async () => ({ ok: false, error: 'rate_limited', retryAfter: 120 }) }));
  await c.api.ensureStatus('en', true);
  await c.api.ensureStatus('en', true);
  assert.equal(c.requests.length, 1);
  assert.equal(c.api.statusStore.getSnapshot().phase, 'error');
  c.advance(120_001);
  c.respond(fixture);
  await c.api.ensureStatus('en', false);
  assert.equal(c.requests.length, 2);
  assert.equal(c.api.statusStore.getSnapshot().phase, 'ready');
});

test('hung fetch times out and can be retried instead of staying in loading forever', async () => {
  const c = client();
  c.respond((_url, { signal }) => new Promise((_resolve, reject) =>
    signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })))));
  const pending = c.api.ensureStatus('en', true);
  assert.equal(c.timeouts.size, 1);
  for (const fn of [...c.timeouts.keys()]) fn();
  await pending;
  assert.equal(c.api.statusStore.getSnapshot().phase, 'error');
  c.respond(fixture);
  await c.api.ensureStatus('en', true);
  assert.equal(c.api.statusStore.getSnapshot().phase, 'ready');
  assert.equal(c.timeouts.size, 0);
});

// Source-page headline rules observed at https://didcodexreset.com/zh/:
// live schedules display rounded confidence. Exact 100% has no ≥ prefix.
test('reported probability has no invented threshold and preserves exact 100%', () => {
  const { api } = client();
  const data = structuredClone(fixture.data);
  for (const [confidence, expected] of [[0.8, '≥80%'], [0.65, '≥65%'], [1, '100%']]) {
    data.nextScheduled.confidence = confidence;
    const rendered = summaryText(api.ResetSummary({ data, t, localeId: 'en', now }));
    assert.ok(rendered.includes(expected));
    assert.match(rendered, /nextScheduleLabel/);
    assert.doesNotMatch(rendered, /todayYes/);
  }
});

test('missing confidence is not fabricated and no schedule uses the source daily answer', () => {
  const { api } = client();
  const data = structuredClone(fixture.data);
  data.nextScheduled.confidence = null;
  let rendered = summaryText(api.ResetSummary({ data, t, localeId: 'en', now }));
  assert.doesNotMatch(rendered, /%/);
  assert.match(rendered, /nextScheduleLabel/);
  data.nextScheduled = null;
  rendered = summaryText(api.ResetSummary({ data, t, localeId: 'en', now }));
  assert.match(rendered, /todayQuestion/);
  assert.match(rendered, /todayNo/);
  assert.doesNotMatch(rendered, /todayYes|%/);
});

test('completed today takes priority over a pending forecast without changing record kind', () => {
  const { api } = client();
  const data = structuredClone(fixture.data);
  data.latestGlobal.completedAt = '2026-10-22T09:00:00Z';
  const rendered = summaryText(api.ResetSummary({ data, t, localeId: 'en', now }));
  assert.match(rendered, /todayQuestion/);
  assert.match(rendered, /todayYes/);
  assert.doesNotMatch(rendered, /%|nextScheduleLabel/);
  assert.equal(data.nextScheduled.kind, 'reset_scheduled');
});

test('a multi-day schedule covering now stays visible without inventing confidence or completion', () => {
  const { api } = client();
  const data = structuredClone(fixture.data);
  data.nextScheduled.confidence = null;
  data.nextScheduled.scheduleWindow = {
    startAt: '2026-10-20T18:00:00Z', endAt: '2026-10-23T18:00:00Z',
  };
  const rendered = summaryText(api.ResetSummary({ data, t, localeId: 'en', now }));
  assert.match(rendered, /nextScheduleLabel/);
  assert.doesNotMatch(rendered, /todayYes|%/);
});


test('two already-open pages share completion dedup state', async () => {
  const shared = { storage: new Map(), notifications: [] };
  const first = client(shared);
  const second = client(shared);
  await first.api.ensureStatus('en', true);
  await second.api.ensureStatus('en', true);
  first.respond(completedToday());
  second.respond(completedToday());
  await first.api.ensureStatus('en', true);
  await second.api.ensureStatus('en', true);
  assert.equal(shared.notifications.length, 1);
});

test('the same completion in both API slots is announced once', async () => {
  const c = client();
  await c.api.ensureStatus('en', true);
  const value = completedToday();
  value.data.latestGlobal.resetType = 'global_and_banked';
  c.respond(value);
  await c.api.ensureStatus('en', true);
  value.data.latestBanked = structuredClone(value.data.latestGlobal);
  await c.api.ensureStatus('en', true);
  assert.equal(c.notifications.length, 1);
});

test('concurrent pages serialize announcement decisions with Web Locks', async () => {
  let tail = Promise.resolve();
  const shared = { storage: new Map(), notifications: [], locks: {
    request(_key, fn) { const pending = tail.then(fn); tail = pending.catch(() => {}); return pending; },
  } };
  const first = client(shared);
  const second = client(shared);
  await Promise.all([first.api.ensureStatus('en', true), second.api.ensureStatus('en', true)]);
  first.respond(completedToday());
  second.respond(completedToday());
  await Promise.all([first.api.ensureStatus('en', true), second.api.ensureStatus('en', true)]);
  assert.equal(shared.notifications.length, 1);
});

test('a previously announced completion remains deduped after a newer snapshot', async () => {
  const c = client();
  await c.api.ensureStatus('en', true);
  const a = completedToday();
  c.respond(a);
  await c.api.ensureStatus('en', true);
  const b = structuredClone(a);
  b.data.latestGlobal.id = 'later-completion';
  b.data.latestGlobal.completedAt = '2026-10-22T10:00:00Z';
  c.respond(b);
  await c.api.ensureStatus('en', true);
  c.respond(a);
  await c.api.ensureStatus('en', true);
  assert.equal(c.notifications.length, 2);
});

// ---- Reset-type regression (all fixture values below are synthetic test data) ----

const completeTodaySlot = (slot, resetType, at = '2026-10-22T09:30:00Z') => {
  const value = structuredClone(fixture);
  value.data[slot].kind = 'reset_completed';
  value.data[slot].resetType = resetType;
  value.data[slot].completedAt = at;
  return value;
};

test('type helpers keep unknown or missing values explicit without inventing global', () => {
  const { api } = client();
  for (const [value, expected] of [
    ['global', 'typeGlobal'], ['banked', 'typeBanked'], ['global_and_banked', 'typeGlobalBanked'],
    ['weird', 'typeUnknown'], ['', 'typeUnknown'], [undefined, 'typeUnknown'], [null, 'typeUnknown'],
  ]) {
    assert.equal(api.resetTypeLabelKey(api.resetTypeOf({ resetType: value })), expected, String(value));
  }
  assert.deepEqual([...api.completedTypeLabelKeys({ global: true, banked: false, unknown: false })], ['typeGlobal']);
  assert.deepEqual([...api.completedTypeLabelKeys({ global: false, banked: true, unknown: true })], ['typeBanked', 'typeUnknown']);
  assert.deepEqual([...api.completedTypeLabelKeys({ global: true, banked: true, unknown: true })], ['typeGlobalBanked', 'typeUnknown']);
  assert.deepEqual([...api.completedTypeLabelKeys({ global: false, banked: false, unknown: false })], []);
});

test('completing only banked today keeps the pending global forecast visible', () => {
  const { api } = client();
  const value = completeTodaySlot('latestBanked', 'banked');
  const verdict = api.reportedVerdict(value.data, now);
  assert.equal(verdict.scheduled, true);
  assert.equal(verdict.type, 'global');
  assert.equal(verdict.percent, 86);
  const rendered = summaryText(api.ResetSummary({ data: value.data, t, localeId: 'en', now }));
  assert.match(rendered, /nextScheduleLabel/);
  assert.match(rendered, /typeGlobal/);
  assert.match(rendered, /todayQuestion todayYes/);
});

test('completing only global today keeps the pending banked forecast visible', () => {
  const { api } = client();
  const value = completeTodaySlot('latestGlobal', 'global');
  value.data.nextScheduled.resetType = 'banked';
  const verdict = api.reportedVerdict(value.data, now);
  assert.equal(verdict.scheduled, true);
  assert.equal(verdict.type, 'banked');
  assert.equal(verdict.percent, 86);
});

test('a joint schedule stays visible until both kinds completed, then reports the joint conclusion', () => {
  const { api } = client();
  const partial = completeTodaySlot('latestBanked', 'banked');
  partial.data.nextScheduled.resetType = 'global_and_banked';
  let verdict = api.reportedVerdict(partial.data, now);
  assert.equal(verdict.scheduled, true);
  assert.equal(verdict.type, 'global_and_banked');
  const separate = structuredClone(partial);
  separate.data.latestGlobal.kind = 'reset_completed';
  separate.data.latestGlobal.resetType = 'global';
  separate.data.latestGlobal.completedAt = '2026-10-22T10:05:00Z';
  verdict = api.reportedVerdict(separate.data, now);
  assert.equal(verdict.scheduled, false);
  assert.equal(verdict.answerKey, 'todayYes');
  const summary = api.ResetSummary({ data: separate.data, t, localeId: 'en', now });
  const rendered = summaryText(summary);
  assert.match(rendered, /typeGlobalBanked/);
  assert.doesNotMatch(rendered, /nextScheduleLabel/);
  assert.equal(descendants(summary).some(n => n.tag === 'time' && n.props.dateTime === separate.data.latestGlobal.completedAt), false);
});

test('one joint completion covers both kinds and its double-slot snapshot stays joint', () => {
  const { api } = client();
  const value = completeTodaySlot('latestGlobal', 'global_and_banked', '2026-10-22T10:00:00Z');
  value.data.nextScheduled.resetType = 'global_and_banked';
  value.data.latestBanked = structuredClone(value.data.latestGlobal);
  const verdict = api.reportedVerdict(value.data, now);
  assert.equal(verdict.scheduled, false);
  assert.equal(verdict.answerKey, 'todayYes');
  const rendered = summaryText(api.ResetSummary({ data: value.data, t: (key) => api.zh[key], localeId: 'zh-CN', now }));
  assert.match(rendered, /全体重置 \+ 重置卡/);
  assert.doesNotMatch(rendered, /nextScheduleLabel/);
});

test('an unknown-type completion never suppresses a typed forecast and stays unknown alone', () => {
  const { api } = client();
  const withForecast = completeTodaySlot('latestGlobal', 'weird');
  let verdict = api.reportedVerdict(withForecast.data, now);
  assert.equal(verdict.scheduled, true);
  assert.equal(verdict.type, 'global');
  assert.equal(verdict.percent, 86);
  assert.equal(api.todayCompletionCoverage(withForecast.data, now).unknown, true);
  const alone = structuredClone(withForecast);
  alone.data.nextScheduled = null;
  verdict = api.reportedVerdict(alone.data, now);
  assert.equal(verdict.scheduled, false);
  assert.equal(verdict.answerKey, 'todayYes');
  const rendered = summaryText(api.ResetSummary({ data: alone.data, t, localeId: 'en', now }));
  assert.match(rendered, /typeUnknown/);
  assert.doesNotMatch(rendered, /typeGlobal|nextScheduleLabel/);
});

test('an unknown-type schedule keeps its forecast even when an unknown reset completed', () => {
  const { api } = client();
  const value = completeTodaySlot('latestGlobal', 'weird');
  value.data.nextScheduled.resetType = 'mystery';
  const verdict = api.reportedVerdict(value.data, now);
  assert.equal(verdict.scheduled, true);
  assert.equal(verdict.type, 'unknown');
});

test('unknown completion times preserve a valid forecast without claiming a completion', () => {
  const { api } = client();
  const value = structuredClone(fixture);
  for (const record of [value.data.latestGlobal, value.data.latestBanked]) {
    record.completedAt = null;
    record.effectiveAt = null;
    record.announcedAt = null;
  }
  assert.equal(api.resetHappenedToday(value.data, now), null);
  for (const type of ['global', 'banked', 'global_and_banked', 'future_type', null]) {
    value.data.nextScheduled.resetType = type;
    const verdict = api.reportedVerdict(value.data, now);
    assert.equal(verdict.scheduled, true, String(type));
    assert.equal(verdict.percent, 86, String(type));
    assert.equal(verdict.completed, null, String(type));
    assert.equal(verdict.type, type === 'future_type' || type === null ? 'unknown' : type);
  }
  value.data.nextScheduled = null;
  assert.equal(api.reportedVerdict(value.data, now).answerKey, 'todayUnknown');
});

test('today completion events carry types and dedupe a joint record across slots', () => {
  const { api } = client();
  const value = structuredClone(fixture);
  value.data.nextScheduled = null;
  const joint = structuredClone(value.data.latestBanked);
  joint.kind = 'reset_completed';
  joint.resetType = 'global_and_banked';
  joint.completedAt = '2026-10-22T10:00:00Z';
  joint.id = 'joint-1';
  value.data.latestGlobal = structuredClone(joint);
  value.data.latestBanked = structuredClone(joint);
  const events = api.todayCompletionEvents(value.data, now);
  assert.deepEqual([...events.map((event) => event.key)], ['id:joint-1']);
  assert.deepEqual([...events.map((event) => event.type)], ['global_and_banked']);
});

test('same-day sequential completions of different types notify separately with their types', async () => {
  const c = client();
  await c.api.ensureStatus('zh-CN', true);
  c.respond(completeTodaySlot('latestGlobal', 'global', '2026-10-22T09:00:00Z'));
  await c.api.ensureStatus('zh-CN', true);
  assert.deepEqual(c.notifications.map((notice) => notice.title), ['Codex 已经重置（全体重置）']);
  const value = completeTodaySlot('latestGlobal', 'global', '2026-10-22T09:00:00Z');
  value.data.latestBanked = {
    ...structuredClone(fixture.data.latestBanked),
    id: 'banked-done',
    resetType: 'banked',
    completedAt: '2026-10-22T10:00:00Z',
  };
  c.respond(value);
  await c.api.ensureStatus('zh-CN', true);
  assert.deepEqual(c.notifications.map((notice) => notice.title), [
    'Codex 已经重置（全体重置）', 'Codex 已经重置（重置卡）',
  ]);
});

test('fresh global and banked completions in one snapshot announce the combined type once', async () => {
  const c = client();
  await c.api.ensureStatus('zh-CN', true);
  const value = structuredClone(fixture);
  value.data.nextScheduled = null;
  value.data.latestGlobal.completedAt = '2026-10-22T09:00:00Z';
  value.data.latestBanked.completedAt = '2026-10-22T09:30:00Z';
  c.respond(value);
  await c.api.ensureStatus('zh-CN', true);
  assert.deepEqual(c.notifications.map((notice) => notice.title), ['Codex 已经重置（全体重置 + 重置卡）']);
});

test('compact history sorts by completion time and keeps both accessible type labels', () => {
  const { api } = client();
  const value = structuredClone(fixture);
  value.data.nextScheduled = null;
  value.data.latestGlobal.completedAt = '2026-10-22T08:00:00Z';
  const tree = api.ResetHistory({ data: value.data, t: (key) => api.zh[key], localeId: 'zh-CN', now });
  const rows = descendants(tree).filter(n => n.props?.className === 'dcr-summary-latest');
  assert.equal(rows.length, 2);
  assert.match(rows[0].props['aria-label'], /最近全体重置/);
  assert.match(rows[1].props['aria-label'], /最近重置卡/);
  assert.ok(rows.every(row => descendants(row).some(n => n.tag === 'time')));
  assert.doesNotMatch(textOf(tree), /最近全体重置|全体重置 \+ 重置卡/);
  value.data.latestBanked.completedAt = '2026-10-22T09:00:00Z';
  const reversed = api.ResetHistory({ data: value.data, t: (key) => api.zh[key], localeId: 'zh-CN', now });
  const reversedRows = descendants(reversed).filter(n => n.props?.className === 'dcr-summary-latest');
  assert.match(reversedRows[0].props['aria-label'], /最近重置卡/);
  assert.match(reversedRows[1].props['aria-label'], /最近全体重置/);
  for (const field of ['completedAt', 'effectiveAt', 'announcedAt']) {
    value.data.latestGlobal[field] = 'invalid time';
  }
  const undated = api.ResetHistory({ data: value.data, t: (key) => api.zh[key], localeId: 'zh-CN', now });
  const undatedRows = descendants(undated).filter(n => n.props?.className === 'dcr-summary-latest');
  assert.match(undatedRows[0].props['aria-label'], /最近重置卡/);
  assert.match(textOf(undatedRows[1]), /时间未知/);
  const joint = {...value.data.latestGlobal, resetType: 'global_and_banked'};
  value.data.latestGlobal = joint;
  value.data.latestBanked = structuredClone(joint);
  const joined = api.ResetHistory({ data: value.data, t: (key) => api.zh[key], localeId: 'zh-CN', now });
  const joinedRows = descendants(joined).filter(n => n.props?.className === 'dcr-summary-latest');
  assert.ok(joinedRows.every(row => row.props.title.includes('全体重置 + 重置卡')));
});

test('the dock groups two direct actions with one keyboard stop in both languages', () => {
  const c = client();
  for (const localeId of ['zh-CN', 'en']) {
    const tree = c.renderDock(localeId);
    const dockDiv = descendants(tree).find((node) => node.props?.className === 'dcr-dock');
    assert.equal(dockDiv.props.role, 'toolbar');
    const controls = descendants(dockDiv).filter(n => n.props?.className === 'dcr-dock-button');
    assert.equal(controls.length, 2);
    assert.equal(controls[0].props['data-provider'], 'codex');
    assert.equal(controls[1].props['data-provider'], 'antigravity');
    assert.equal(controls[0].props.tabIndex, 0);
    assert.equal(controls[1].props.tabIndex, -1);
  }
});

test('the primary heading explicitly reports no completion despite a future forecast', () => {
  const { api } = client();
  const tree = api.ResetSummary({data: fixture.data, t: (key) => api.zh[key], localeId: 'zh-CN', now});
  const forecast = descendants(tree).find(n => n.props?.className === 'dcr-forecast');
  const answer = descendants(forecast).find(n => n.props?.className === 'dcr-reset-state');
  assert.equal(textOf(answer), '否');
  assert.match(tree.props['aria-label'], /今天重置了吗？ 否/);
  const heading = descendants(forecast).find(n => n.tag === 'h3');
  assert.equal(visibleText(heading), '今天重置了吗？否');
  assert.equal(descendants(forecast).some(n => n.tag === 'svg'), false);
  assert.match(textOf(forecast), /明天 02:00/);
  assert.match(textOf(forecast), /≥86%/);
});

test('the primary heading shows the confirmed reset type in both languages', () => {
  const { api } = client();
  for (const [slot, type, forecastType, zhType, enType] of [
    ['latestBanked', 'banked', 'global', '重置卡', 'Banked reset'],
    ['latestGlobal', 'global', 'banked', '全体重置', 'Global reset'],
    ['latestGlobal', 'global_and_banked', 'global_and_banked', '全体重置 + 重置卡', 'Global + Banked reset'],
    ['latestGlobal', 'future_type', 'global', '类型未知', 'Unknown type'],
  ]) {
    const value = completeTodaySlot(slot, type);
    value.data.nextScheduled.resetType = forecastType;
    for (const [localeId, messages, expected, typeLabel] of [['zh-CN', api.zh, '是', zhType], ['en', api.en, 'Yes', enType]]) {
      const tree = api.ResetSummary({data: value.data, t: (key) => messages[key], localeId, now});
      const heading = descendants(tree).find(n => n.tag === 'h3');
      const answer = descendants(heading).find(n => n.props?.className === 'dcr-reset-state');
      assert.equal(textOf(answer), expected);
      assert.ok(visibleText(heading).includes(typeLabel), `${localeId}: ${typeLabel} is missing from the visible heading`);
      if (type !== forecastType) {
        assert.ok(!visibleText(heading).includes(messages[api.resetTypeLabelKey(forecastType)]));
      }
    }
  }
});

test('unknown completion timestamps stay explicitly unknown while the valid forecast remains', () => {
  const { api } = client();
  const data = structuredClone(fixture.data);
  for (const record of [data.latestGlobal, data.latestBanked]) {
    record.completedAt = record.effectiveAt = record.announcedAt = null;
  }
  const tree = api.ResetSummary({data, t: (key) => api.zh[key], localeId: 'zh-CN', now});
  const heading = descendants(tree).find(n => n.tag === 'h3');
  const answer = descendants(heading).find(n => n.props?.className === 'dcr-reset-state');
  assert.equal(textOf(answer), '—');
  assert.equal(visibleText(heading), '今天重置了吗？—');
  assert.equal(heading.props['aria-label'], '今天重置了吗？ 无法确认');
  assert.match(textOf(tree), /≥86%/);
});

test('a source post renders one language and offers a single button for the other', () => {
  const { api } = client();
  for (const [localeId, expected, switchLabel] of [
    ['zh-CN', fixture.data.nextScheduled.translatedText, 'English'],
    ['en', fixture.data.nextScheduled.text, '中文'],
  ]) {
    const post = api.SourcePost({data: fixture.data, localeId, t: (key) => api.en[key]});
    assert.equal(post.tag, 'article');
    const source = descendants(post).find(n => n.tag === 'a');
    assert.equal(source.props.href, fixture.data.nextScheduled.source.url);
    const paragraphs = descendants(post).filter(n => n.props?.className === 'dcr-post-text');
    assert.equal(paragraphs.length, 1);
    assert.equal(paragraphs[0].props.lang, localeId);
    assert.equal(textOf(paragraphs[0]), expected);
    const controls = descendants(post).filter(n => n.props?.className === 'dcr-post-language');
    assert.equal(controls.length, 1);
    assert.equal(textOf(controls[0]), switchLabel);
  }
});

function operatorCompletionFixture() {
  const completionId = 'manual:completion';
  const completedAt = '2026-11-12T22:30:00.000Z';
  const status = {
    ok: true,
    data: {
      currentTime: '2026-11-13T06:20:00.000Z',
      timeZone: 'Asia/Shanghai',
      latestGlobal: { ...fixture.data.latestGlobal, announcedAt: '2026-10-28T06:29:38.000Z' },
      latestBanked: {
        id: completionId,
        kind: 'reset_completed',
        resetType: 'banked',
        announcedAt: null,
        effectiveAt: completedAt,
        completedAt,
        text: null,
        translatedText: null,
        source: { origin: 'operator', postId: null, handle: null, url: null },
        relatedRecordIds: ['102', '103', '105', '106', '107', '108'],
      },
      nextScheduled: null,
    },
  };
  const schedule = (id, fields) => ({
    id,
    kind: 'reset_scheduled',
    resetType: 'banked',
    announcedAt: '2026-11-12T21:59:39.000Z',
    effectiveAt: '2026-11-12T08:00:00.000Z',
    completedAt,
    text: 'The banked reset has been activated.',
    translatedText: '重置卡已启用。',
    source: { origin: 'x', postId: id, handle: 'thsottiaux', url: 'https://x.com/thsottiaux/status/' + id },
    scheduleState: 'fulfilled',
    completionRecordId: completionId,
    ...fields,
  });
  const announcement = schedule('101');
  const records = {
    ok: true,
    data: {
      items: [
        schedule('104', {
          announcedAt: '2026-11-12T22:20:00.000Z',
          completionRecordId: 'manual:unrelated',
          text: 'Unrelated reset announced on the same day.',
        }),
        schedule('103', {
          announcedAt: '2026-11-12T22:10:00.000Z',
          source: { origin: 'x', postId: '103', handle: 'thsottiaux', url: 'https://x.com/another/status/103' },
        }),
        schedule('105', {
          announcedAt: '2026-11-12T22:22:00.000Z',
          completionRecordId: 'manual:unrelated',
        }),
        schedule('106', {
          announcedAt: '2026-11-12T22:23:00.000Z',
          completionRecordId: null,
          scheduleState: 'pending',
        }),
        schedule('107', { announcedAt: 'invalid announcement date' }),
        schedule('108', {
          announcedAt: '2026-11-12T22:24:00.000Z',
          text: '  ',
          translatedText: null,
        }),
        schedule('102', { announcedAt: '2026-11-11T06:57:08.000Z', completionRecordId: null, text: 'Earlier hint.' }),
        announcement,
      ],
    },
  };
  return { status, records, announcement, completedAt };
}

const jsonResponse = (body, init = {}) => ({
  ok: true, headers: new Headers(), json: async () => body, ...init,
});
const featuredPost = (tree) => descendants(tree).find(n => n.props?.className === 'dcr-source-post');

test('a manual Banked completion shows its newest linked Tibo announcement after refresh', async () => {
  const c = client();
  const { status, records, announcement, completedAt } = operatorCompletionFixture();
  const current = Date.parse(status.data.currentTime);
  c.advance(current - now);
  c.respond((raw) => jsonResponse(new URL(raw).pathname.endsWith('/status') ? status : records));
  await c.api.ensureStatus('zh-CN', true);
  await flush();
  dockButton(c.renderDock()).props.onClick();
  for (const [localeId, message, other] of [
    ['zh-CN', announcement.translatedText, 'English'],
    ['en', announcement.text, '中文'],
  ]) {
    const post = featuredPost(c.renderDock(localeId));
    const nodes = descendants(post);
    assert.equal(textOf(nodes.find(n => n.props?.className === 'dcr-post-text')), message);
    assert.equal(nodes.find(n => n.tag === 'a').props.href, announcement.source.url);
    assert.equal(nodes.find(n => n.tag === 'time').props.dateTime, announcement.announcedAt);
    assert.deepEqual(nodes.filter(n => n.tag === 'button').map(textOf), [other]);
  }
  assert.equal(c.requests.length, 2);
  const recordsUrl = new URL(c.requests[1].url);
  assert.equal(recordsUrl.pathname, '/openapi/v1/records');
  assert.equal(recordsUrl.searchParams.get('kind'), 'reset_scheduled');
  assert.equal(recordsUrl.searchParams.get('lang'), 'zh-CN');
  const tree = c.renderDock();
  assert.equal(textOf(descendants(tree).find(n => n.props?.className === 'dcr-reset-state')), '是');
  const heading = descendants(tree).find(n => n.props?.className === 'dcr-reset-heading');
  const completion = descendants(heading).find(n => n.tag === 'time');
  assert.equal(completion.props.dateTime, completedAt);
  assert.equal(textOf(completion), '06:30');
  assert.match(textOf(tree), /暂无排期/);
  const history = descendants(tree).find(n => n.props?.className === 'dcr-recent');
  assert.equal(descendants(history).find(n => n.tag === 'time').props.dateTime, completedAt);
});

test('a direct related ID can recover a fulfilled announcement and preserve authorless X URLs', async () => {
  const c = client();
  const { status, records, announcement } = operatorCompletionFixture();
  status.data.latestBanked.relatedRecordIds = [announcement.id];
  announcement.completionRecordId = null;
  announcement.source.url = 'https://twitter.com/i/web/status/' + announcement.id;
  c.respond((raw) => jsonResponse(new URL(raw).pathname.endsWith('/status') ? status : records));
  await c.api.ensureStatus('en', true);
  await flush();
  dockButton(c.renderDock('en')).props.onClick();
  const post = featuredPost(c.renderDock('en'));
  assert.equal(descendants(post).find(n => n.tag === 'a').props.href, announcement.source.url);
});

test('a slow supplemental request leaves the status and notification ready, then can retry', async () => {
  const c = client();
  const { status, records, announcement } = operatorCompletionFixture();
  const initial = structuredClone(status);
  initial.data.latestBanked = null;
  c.advance(Date.parse(status.data.currentTime) - now);
  c.respond(initial);
  await c.api.ensureStatus('zh-CN', true);
  dockButton(c.renderDock()).props.onClick();
  let relatedSignal;
  c.respond((raw, { signal }) => {
    if (new URL(raw).pathname.endsWith('/status')) return jsonResponse(status);
    relatedSignal = signal;
    return new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
  });
  await c.api.ensureStatus('zh-CN', true);
  assert.equal(c.api.statusStore.getSnapshot().phase, 'ready');
  assert.equal(c.notifications.length, 1);
  assert.equal(descendants(featuredPost(c.renderDock())).find(n => n.tag === 'a').props.href, status.data.latestGlobal.source.url);
  assert.equal(c.timeouts.size, 1);
  for (const timeout of c.timeouts.keys()) timeout();
  await flush();
  assert.equal(relatedSignal.aborted, true);
  assert.equal(c.timeouts.size, 0);
  assert.equal(c.api.statusStore.getSnapshot().phase, 'ready');
  c.respond((raw) => jsonResponse(new URL(raw).pathname.endsWith('/status') ? status : records));
  await c.api.ensureStatus('zh-CN', true);
  assert.equal(c.requests.filter(r => new URL(r.url).pathname.endsWith('/records')).length, 1);
  c.advance(60_001);
  await c.api.ensureStatus('zh-CN', true);
  await flush();
  assert.equal(c.requests.filter(r => new URL(r.url).pathname.endsWith('/records')).length, 2);
  assert.equal(descendants(featuredPost(c.renderDock())).find(n => n.tag === 'a').props.href, announcement.source.url);
  assert.equal(c.notifications.length, 1);
});

test('a new completion can fetch its own linked post after an older lookup finishes', async () => {
  const c = client();
  const { status, records, announcement } = operatorCompletionFixture();
  const updatedStatus = structuredClone(status);
  updatedStatus.data.latestBanked.id = 'manual:later-completion';
  updatedStatus.data.latestBanked.relatedRecordIds = ['201'];
  const later = {
    ...announcement,
    id: '201',
    announcedAt: '2026-11-12T22:09:00.000Z',
    completionRecordId: updatedStatus.data.latestBanked.id,
    source: { ...announcement.source, postId: '201', url: 'https://x.com/thsottiaux/status/201' },
  };
  let finish;
  c.respond((raw) => {
    if (new URL(raw).pathname.endsWith('/status')) return jsonResponse(status);
    return new Promise((resolve) => { finish = () => resolve(jsonResponse(records)); });
  });
  await c.api.ensureStatus('en', true);
  c.respond((raw) => jsonResponse(new URL(raw).pathname.endsWith('/status')
    ? updatedStatus : { ok: true, data: { items: [later] } }));
  await c.api.ensureStatus('en', true);
  assert.equal(c.requests.length, 3);
  finish();
  await flush();
  assert.equal(c.requests.length, 4);
  dockButton(c.renderDock('en')).props.onClick();
  const post = featuredPost(c.renderDock('en'));
  assert.equal(descendants(post).find(n => n.tag === 'a').props.href, later.source.url);
});

test('a rate-limited history refresh preserves the displayed source post during cooldown', async () => {
  const c = client();
  const { status, records, announcement } = operatorCompletionFixture();
  let recordsRequests = 0;
  c.respond((raw) => {
    if (new URL(raw).pathname.endsWith('/status')) return jsonResponse(status);
    recordsRequests += 1;
    if (recordsRequests !== 2) return jsonResponse(records);
    return jsonResponse({ ok: false, error: 'rate_limited' }, {
      ok: false, status: 429, headers: new Headers({ 'Retry-After': '120' }),
    });
  });
  await c.api.ensureStatus('en', true);
  await flush();
  dockButton(c.renderDock('en')).props.onClick();
  c.advance(60_001);
  await c.api.ensureStatus('en', true);
  await flush();
  assert.equal(c.api.statusStore.getSnapshot().phase, 'ready');
  assert.equal(descendants(featuredPost(c.renderDock('en'))).find(n => n.tag === 'a').props.href, announcement.source.url);
  c.advance(61_000);
  await c.api.ensureStatus('en', true);
  assert.equal(recordsRequests, 2);
  c.advance(60_000);
  await c.api.ensureStatus('en', true);
  await flush();
  assert.equal(recordsRequests, 3);
});

test('missing translation falls back to available source text without inventing a translation', () => {
  const { api } = client();
  const data = structuredClone(fixture.data);
  data.nextScheduled.translatedText = null;
  const post = api.SourcePost({data, localeId: 'zh-CN', preferredLanguage: 'zh-CN', t: (key) => api.zh[key]});
  const paragraph = descendants(post).find(n => n.props?.className === 'dcr-post-text');
  assert.equal(paragraph.props.lang, 'en');
  assert.equal(textOf(paragraph), data.nextScheduled.text);
  assert.equal(descendants(post).some(n => n.props?.className === 'dcr-post-language'), false);
});

test('source language selection calls the supplied handler with the requested language', () => {
  const { api } = client();
  const changes = [];
  const post = api.SourcePost({data: fixture.data, localeId: 'zh-CN', t, onLanguageChange: language => changes.push(language)});
  const english = descendants(post).find(n => n.props?.className === 'dcr-post-language' && textOf(n) === 'English');
  english.props.onClick();
  assert.deepEqual(changes, ['en']);
});

// Dual-source network and notification isolation. All responses are synthetic.
function antigravityStatus() {
  return {
    ok: true,
    data: {
      currentTime: fixture.data.currentTime, timeZone: 'Asia/Shanghai',
      latestBanked: null, nextScheduled: null,
      latestGlobal: {
        id: '456', signalId: 'agy-1', kind: 'reset_completed', resetType: 'global',
        author: { displayName: 'Varun Mohan', handle: '_mohansolo' },
        source: { origin: 'x', handle: '_mohansolo', postId: '456', url: 'https://x.com/_mohansolo/status/456' },
        text: 'Quota refresh.', translatedText: '额度刷新。', scope: { modelScope: 'gemini' },
        completedAt: null, effectiveAt: null, announcedAt: '2026-10-22T09:30:00Z',
      },
    },
  };
}

test('out-of-order responses and language switches share work only within a provider', async () => {
  const c = client();
  const { codex, antigravity } = c.api.feeds;
  const agy = antigravityStatus();
  let finishCodex;
  c.respond((url) => new URL(url).hostname === 'agyreset.com'
    ? jsonResponse(agy)
    : new Promise(resolve => { finishCodex = () => resolve(jsonResponse(fixture)); }));
  const pending = codex.ensureStatus('en', false);
  assert.equal(codex.ensureStatus('zh-CN', true), pending);
  await antigravity.ensureStatus('en', false);
  assert.equal(codex.statusStore.getSnapshot().entry, null);
  assert.equal(antigravity.statusStore.getSnapshot().entry.data, agy.data);
  finishCodex();
  await pending;
  await Promise.all([codex.ensureStatus('en', false), antigravity.ensureStatus('zh-CN', false)]);
  assert.equal(codex.statusStore.getSnapshot().entry.data, fixture.data);
  assert.equal(antigravity.statusStore.getSnapshot().entry.data, agy.data);
  assert.deepEqual(c.requests.map(r => new URL(r.url).origin), ['https://didcodexreset.com', 'https://agyreset.com']);
  for (const { url, options } of c.requests) {
    const parsed = new URL(url);
    assert.equal(parsed.pathname, '/openapi/v1/status');
    assert.equal(parsed.searchParams.get('lang'), 'zh-CN');
    assert.equal(parsed.searchParams.get('timeZone'), 'Asia/Shanghai');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'no-referrer');
  }
  assert.equal(c.notifications.length, 0);
});

test('malformed status preserves that source’s last good data and valid empty slots recover', async () => {
  const c = client();
  const { codex, antigravity } = c.api.feeds;
  const agy = antigravityStatus();
  await codex.ensureStatus('en', false);
  c.respond(agy);
  await antigravity.ensureStatus('en', false);
  c.respond({ ok: true, data: {} });
  await antigravity.ensureStatus('en', true);
  assert.equal(antigravity.statusStore.getSnapshot().phase, 'error');
  assert.equal(antigravity.statusStore.getSnapshot().entry.data, agy.data);
  assert.equal(codex.statusStore.getSnapshot().phase, 'ready');
  const empty = { ...agy.data, latestGlobal: null };
  c.respond({ ok: true, data: empty });
  await antigravity.ensureStatus('en', true);
  assert.equal(antigravity.statusStore.getSnapshot().phase, 'ready');
  assert.equal(antigravity.statusStore.getSnapshot().entry.data, empty);
  assert.equal(codex.statusStore.getSnapshot().entry.data, fixture.data);
});

test('non-JSON 429 is respected for one source while the other remains usable', async () => {
  const c = client();
  const { codex, antigravity } = c.api.feeds;
  c.respond(() => ({
    ok: false, status: 429, headers: new Headers({ 'Retry-After': '12' }),
    json: async () => { throw new Error('not JSON'); },
  }));
  await antigravity.ensureStatus('zh-CN', true);
  assert.equal(antigravity.statusStore.getSnapshot().retryAt, now + 12_000);
  c.respond(fixture);
  await codex.ensureStatus('en', false);
  assert.equal(codex.statusStore.getSnapshot().phase, 'ready');
  c.advance(11_999);
  c.respond(antigravityStatus());
  await antigravity.ensureStatus('en', true);
  assert.equal(c.requests.length, 2);
  c.advance(1);
  await antigravity.ensureStatus('en', false);
  assert.equal(antigravity.statusStore.getSnapshot().phase, 'ready');
  assert.equal(c.requests.length, 3);
});

test('the last available API request is spent on status, deferring supplemental work until reset', async () => {
  const c = client();
  const { antigravity } = c.api.feeds;
  const { status, records } = operatorCompletionFixture();
  const reset = new Date(now + 90_000);
  c.respond(() => jsonResponse(status, { headers: new Headers({
    'X-RateLimit-Remaining': '0', 'X-RateLimit-Reset': reset.toISOString(),
  }) }));
  await antigravity.ensureStatus('zh-CN', true);
  assert.equal(antigravity.statusStore.getSnapshot().phase, 'ready');
  assert.equal(antigravity.statusStore.getSnapshot().retryAt, +reset);
  c.advance(89_999);
  await antigravity.ensureStatus('en', true);
  assert.equal(c.requests.length, 1);
  c.advance(1);
  c.respond((url) => jsonResponse(new URL(url).pathname.endsWith('/status') ? status : records));
  await antigravity.ensureStatus('en', true);
  await flush();
  assert.equal(c.requests.length, 3);
  assert.equal(antigravity.relatedSchedulesStore.getSnapshot(), records.data.items);
});

test('same completion IDs resolve against different record pages and cooldowns are per host', async () => {
  const c = client();
  const { codex, antigravity } = c.api.feeds;
  const { status, records } = operatorCompletionFixture();
  const agyRecords = { ok: true, data: { items: [{ ...records.data.items[0], id: 'agy-only' }] } };
  c.respond((raw) => {
    const url = new URL(raw);
    if (url.pathname.endsWith('/status')) return jsonResponse(status);
    assert.equal(url.searchParams.get('kind'), 'reset_scheduled');
    assert.equal(url.searchParams.get('lang'), 'zh-CN');
    assert.equal(url.searchParams.has('timeZone'), false);
    return jsonResponse(url.hostname === 'agyreset.com' ? agyRecords : records);
  });
  await Promise.all([codex.ensureStatus('en', false), antigravity.ensureStatus('en', false)]);
  await flush();
  assert.equal(codex.relatedSchedulesStore.getSnapshot(), records.data.items);
  assert.equal(antigravity.relatedSchedulesStore.getSnapshot(), agyRecords.data.items);
  c.advance(60_001);
  c.respond((url) => new URL(url).pathname.endsWith('/status')
    ? jsonResponse(status)
    : jsonResponse({ ok: false, retryAfter: 90 }, { ok: false, status: 429 }));
  await antigravity.ensureStatus('en', true);
  await flush();
  assert.equal(antigravity.statusStore.getSnapshot().phase, 'ready');
  assert.equal(antigravity.statusStore.getSnapshot().retryAt, now + 150_001);
  assert.equal(antigravity.relatedSchedulesStore.getSnapshot(), agyRecords.data.items);
  const before = c.requests.length;
  await antigravity.ensureStatus('en', true);
  c.respond(fixture);
  await codex.ensureStatus('en', true);
  assert.equal(c.requests.length, before + 1);
  assert.equal(codex.statusStore.getSnapshot().retryAt, 0);
});

test('both providers notify the same signal independently and ignore replacement posts', async () => {
  const locks = new Set();
  const c = client({ locks: { request(key, fn) { locks.add(key); return fn(); } } });
  const { codex, antigravity } = c.api.feeds;
  antigravity.notices.set(true);
  const refresh = () => Promise.all([codex.ensureStatus('en', true), antigravity.ensureStatus('zh-CN', true)]);
  await refresh();
  const event = antigravityStatus();
  c.respond(event);
  await refresh();
  assert.deepEqual(c.notifications.map(n => n.title).sort(), [
    'Antigravity 已经重置（Gemini）', 'Codex has reset (Gemini)',
  ]);
  assert.deepEqual(c.notifications.map(n => n.options.tag).sort(), [
    'antigravity-reset-completed', 'codex-reset-completed',
  ]);
  assert.equal(locks.size, 2);
  event.data.latestGlobal.id = 'another-post';
  event.data.latestGlobal.signalVersion = 2;
  await refresh();
  assert.equal(c.notifications.length, 2);
  event.data.latestGlobal.signalId = 'another-signal';
  await refresh();
  assert.equal(c.notifications.length, 4);
});

test('Codex v0.6.4 post IDs migrate quietly; Antigravity starts with its own silent baseline', async () => {
  const key = 'dsh-codex-reset-tracker.reset-notice.v1';
  const storage = new Map([[key, JSON.stringify({ keys: ['id:456'] })]]);
  const c = client({ storage });
  const event = antigravityStatus();
  c.respond(event);
  await Promise.all(Object.values(c.api.feeds).map(feed => feed.ensureStatus('en', true)));
  assert.equal(c.notifications.length, 0);
  assert.ok(JSON.parse(storage.get(key)).keys.includes('signal:agy-1'));
  event.data.latestGlobal.id = 'updated-id';
  const reloaded = client({ storage });
  reloaded.respond(event);
  await Promise.all(Object.values(reloaded.api.feeds).map(feed => feed.ensureStatus('en', true)));
  assert.equal(reloaded.notifications.length, 0);
});

test('shared polling survives immediate remount and suspends hidden pages without permission', async () => {
  const c = client({ permission: { current: 'default', requests: 0 } });
  const { codex, antigravity } = c.api.feeds;
  c.respond(url => jsonResponse(new URL(url).hostname === 'agyreset.com' ? antigravityStatus() : fixture));
  const stop = codex.retainStatusPolling('zh-CN');
  stop();
  const stopA = codex.retainStatusPolling('zh-CN');
  const stopB = codex.retainStatusPolling('en');
  const stopAg = antigravity.retainStatusPolling('en');
  await flush();
  assert.equal(c.requests.length, 2);
  assert.equal(c.intervals.size, 2);
  stopA();
  stopA();
  assert.equal(c.intervals.size, 2);
  c.document.visibilityState = 'hidden';
  c.advance(600_000);
  for (const poll of c.intervals.keys()) poll();
  assert.equal(c.requests.length, 2);
  c.permission.current = 'granted';
  codex.notices.set(true);
  for (const poll of c.intervals.keys()) poll();
  await flush();
  assert.equal(c.requests.length, 3);
  antigravity.notices.set(true);
  for (const poll of c.intervals.keys()) poll();
  await flush();
  assert.equal(c.requests.length, 4);
  stopB();
  stopAg();
  assert.equal(c.intervals.size, 0);
  assert.equal(c.timeouts.size, 0);
});

test('final release aborts status and supplemental requests and ignores late results', async () => {
  const c = client();
  const { status, records } = operatorCompletionFixture();
  const { codex, antigravity } = c.api.feeds;
  const late = [];
  c.respond((raw, { signal }) => {
    const url = new URL(raw);
    if (url.hostname === 'didcodexreset.com' && url.pathname.endsWith('/status')) return jsonResponse(status);
    return new Promise(resolve => late.push({
      signal, finish: () => resolve(jsonResponse(url.pathname.endsWith('/status') ? antigravityStatus() : records)),
    }));
  });
  const stopA = codex.retainStatusPolling('en');
  const stopB = antigravity.retainStatusPolling('en');
  await flush();
  assert.equal(late.length, 2);
  stopA();
  stopB();
  await flush();
  assert.ok(late.every(req => req.signal.aborted));
  assert.equal(c.timeouts.size, 0);
  for (const req of late) req.finish();
  await flush();
  assert.equal(codex.relatedSchedulesStore.getSnapshot().length, 0);
  assert.equal(antigravity.statusStore.getSnapshot().entry, null);
  c.respond(antigravityStatus());
  const stop = antigravity.retainStatusPolling('en');
  await flush();
  assert.equal(antigravity.statusStore.getSnapshot().phase, 'ready');
  stop();
});

test('reconnect retries a network failure even after a recent success but respects 429', async () => {
  const c = client();
  const { antigravity } = c.api.feeds;
  c.respond(antigravityStatus());
  const stop = antigravity.retainStatusPolling('en');
  await flush();
  c.respond(() => { throw new Error('offline'); });
  await antigravity.ensureStatus('en', true);
  assert.equal(antigravity.statusStore.getSnapshot().phase, 'error');
  c.respond(antigravityStatus());
  c.window.dispatchEvent(new Event('online'));
  await flush();
  assert.equal(antigravity.statusStore.getSnapshot().phase, 'ready');
  c.respond(() => jsonResponse({ ok: false, retryAfter: 13 }, { ok: false, status: 429 }));
  await antigravity.ensureStatus('en', true);
  c.window.dispatchEvent(new Event('online'));
  await flush();
  assert.equal(c.requests.length, 4);
  assert.equal(antigravity.statusStore.getSnapshot().retryAt, now + 13_000);
  stop();
});

test('either status button opens the right source and keyboard preference survives a reload', async () => {
  const storage = new Map();
  const c = client({ storage });
  c.respond(url => jsonResponse(new URL(url).hostname === 'agyreset.com' ? antigravityStatus() : fixture));
  await Promise.all(Object.values(c.api.feeds).map(feed => feed.ensureStatus('zh-CN', false)));
  const button = id => descendants(c.renderDock()).find(n => n.props?.className === 'dcr-dock-button' && n.props['data-provider'] === id);
  assert.equal(button('codex').props['data-signal'], 'forecast');
  assert.equal(button('antigravity').props['data-signal'], 'confirmed');
  button('antigravity').props.onClick();
  const tree = c.renderDock();
  assert.equal(button('antigravity').props['aria-expanded'], true);
  assert.equal(button('codex').props['aria-expanded'], false);
  const dialog = descendants(tree).find(n => n.props?.role === 'dialog');
  assert.equal(dialog.props['data-provider'], 'antigravity');
  const tabs = descendants(dialog).filter(n => n.props?.role === 'tab');
  assert.equal(tabs.length, 2);
  assert.equal(tabs[1].props['aria-selected'], true);
  assert.match(textOf(dialog), /Varun Mohan/);
  assert.match(textOf(dialog), /Gemini/);
  assert.doesNotMatch(textOf(dialog), /Tibo|Day 17|重置卡/);
  assert.equal(descendants(dialog).find(n => n.props?.className?.includes('dcr-source-link'))?.props.href, 'https://agyreset.com/zh/');
  const post = featuredPost(dialog);
  assert.equal(descendants(post).find(n => n.tag === 'a').props.href, 'https://x.com/_mohansolo/status/456');
  assert.doesNotMatch(textOf(post), /Tibo/);
  const reopened = client({ storage });
  assert.equal(reopened.api.selectedSource.getSnapshot(), 'antigravity');
  tabs[0].props.onClick({ currentTarget: { focus() {} } });
  assert.equal(button('codex').props['aria-expanded'], true);
  assert.match(textOf(featuredPost(c.renderDock())), /Tibo/);
  assert.equal(c.requests.length, 2);
  button('codex').props.onClick();
  assert.equal(descendants(c.renderDock()).find(n => n.props?.role === 'dialog'), undefined);
});

test('blocked or invalid preferences still allow both sources to be selected', () => {
  const blocked = client({ storageBlocked: true });
  blocked.api.chooseSource('antigravity');
  assert.equal(blocked.api.selectedSource.getSnapshot(), 'antigravity');
  assert.doesNotThrow(() => blocked.renderDock('en'));
  const invalid = client({storage: new Map([['dsh-codex-reset-tracker.provider.v1', 'constructor']])});
  assert.equal(invalid.api.selectedSource.getSnapshot(), 'codex');
});

test('announcement timestamps never present as completion times and deadlines use the end of a window', () => {
  const { api } = client();
  const t = api.makeT(k => api.zh[k]);
  const { data } = antigravityStatus();
  const history = api.ResetHistory({data, t, localeId: 'zh-CN', now});
  assert.match(textOf(history), /公告 10\/22 17:30/);
  data.nextScheduled = { ...fixture.data.nextScheduled, scope: {plans:['plus']}, scheduleConstraint: 'deadline',
    scheduleWindow: {startAt:'2026-10-22T11:00:00Z', endAt:'2026-10-22T12:00:00Z'} };
  const summary = api.ResetSummary({data,t,localeId:'zh-CN',now});
  const heading = descendants(summary).find(n => n.tag === 'h3');
  assert.match(textOf(heading), /Gemini/);
  assert.doesNotMatch(textOf(heading), /17:30|Plus/);
  assert.match(textOf(summary), /Plus · 最迟.*今天 20:00/);
  assert.doesNotMatch(textOf(summary), /19:00/);
  data.nextScheduled.schedulePrecision = 'date';
  assert.doesNotMatch(textOf(api.ResetSummary({data,t,localeId:'zh-CN',now})), /20:00/);
});

test('scope follows the record and only the attributed original post is linked', () => {
  const { api } = client();
  const record = antigravityStatus().data.latestGlobal;
  const t = api.makeT(k => api.en[k]);
  assert.equal(api.scopeDetails(record,t), 'Gemini');
  record.scope = {plans: ['pro','ultra','unknown'], windows: ['weekly'], modelScope: 'named', modelIds:['model-x.1']};
  assert.equal(api.scopeDetails(record,t), 'model-x.1 · Pro · Ultra · Weekly limit');
  assert.equal(api.postSource(record).name, 'Varun Mohan');
  for (const url of ['http://x.com/_mohansolo/status/456', 'https://x.com.evil.example/_mohansolo/status/456',
    'https://x.com/_mohansolo/status/999', 'https://x.com/other/status/456', 'https://a@x.com/_mohansolo/status/456',
    'javascript:alert(1)', 'https://example.org/news']) {
    assert.equal(api.postSource({...record,source:{...record.source,url}}), null);
  }
  record.author.avatarUrl = 'https://other.example/img.png';
  const post = api.SourcePost({data:{latestGlobal:record}, t, localeId:'en', provider:api.PROVIDERS.antigravity});
  assert.equal(descendants(post).some(n=>n.tag==='img'),false);
  record.author.avatarUrl = '/news/avatars/123456789abcdef0123456789abcdef0.webp';
  const safe = api.SourcePost({data:{latestGlobal:record}, t, localeId:'en', provider:api.PROVIDERS.antigravity});
  assert.equal(descendants(safe).find(n=>n.tag==='img').props.src,'https://agyreset.com'+record.author.avatarUrl);
});

test('future-dated completions cannot cancel a pending forecast or send a notice', async () => {
  const c = client();
  await c.api.ensureStatus('zh-CN', false);
  const value = completedToday();
  value.data.latestGlobal.completedAt='2026-10-22T10:30:00Z';
  c.respond(value);
  await c.api.ensureStatus('zh-CN', true);
  assert.equal(c.api.resetHappenedToday(value.data,now),null);
  assert.equal(c.api.reportedVerdict(value.data,now).percent,86);
  assert.equal(c.notifications.length,0);
});

test('each notification switch persists separately without prompting for an existing grant', async () => {
  const storage = new Map();
  const c = client({storage});
  const {codex,antigravity}=c.api.feeds;
  assert.equal(codex.notices.getSnapshot(),true);
  assert.equal(antigravity.notices.getSnapshot(),false);
  const t = c.api.makeT(key=>c.api.zh[key]);
  const control = id=>c.api.NoticePermissionControl({t,provider:c.api.PROVIDERS[id]});
  control('codex').props.onClick();
  control('antigravity').props.onClick();
  assert.equal(control('codex').props['aria-pressed'],false);
  assert.equal(control('antigravity').props['aria-pressed'],true);
  assert.equal(c.permission.requests,0);
  const reloaded = client({storage});
  assert.equal(reloaded.api.feeds.codex.notices.getSnapshot(),false);
  assert.equal(reloaded.api.feeds.antigravity.notices.getSnapshot(),true);
  const both = () => Promise.all(Object.values(reloaded.api.feeds).map(feed=>feed.ensureStatus('zh-CN',true)));
  await both();
  reloaded.respond(antigravityStatus());
  await both();
  assert.deepEqual(reloaded.notifications.map(n=>n.title),['Antigravity 已经重置（Gemini）']);
});

test('a first browser grant only opts the requesting service in', async () => {
  const permission={current:'default',requests:0};
  const storage=new Map();
  const c=client({storage,permission});
  const control=c.api.NoticePermissionControl({t,provider:c.api.PROVIDERS.antigravity});
  permission.current='granted';
  control.props.onClick();
  await flush();
  assert.equal(permission.requests,1);
  const next=client({storage,permission});
  assert.equal(next.api.feeds.antigravity.notices.getSnapshot(),true);
  assert.equal(next.api.feeds.codex.notices.getSnapshot(),false);
});

test('one completed model, plan or window never suppresses another pending scope', () => {
  const { api } = client();
  for (const [actual, pending, keep] of [
    [{ modelScope: 'gemini' }, { modelScope: 'third_party' }, true],
    [{ modelScope: 'gemini' }, { modelScope: 'all_models' }, true],
    [{ modelScope: 'all_models' }, { modelScope: 'gemini' }, false],
    [{ modelScope: 'named', modelIds: ['alpha'] }, { modelScope: 'named', modelIds: ['alpha', 'beta'] }, true],
    [{ plans: ['plus'] }, { plans: ['pro'] }, true],
    [{ plans: ['all'] }, { plans: ['pro'] }, false],
    [{ windows: ['weekly'] }, { windows: ['five_hour'] }, true],
  ]) {
    const { data } = completeTodaySlot('latestGlobal', 'global');
    data.latestGlobal.scope = actual;
    data.nextScheduled.scope = pending;
    const verdict = api.reportedVerdict(data, now);
    assert.equal(verdict.scheduled, keep, JSON.stringify({ actual, pending }));
    assert.equal(verdict.completed.global, true);
  }
});

test('a compressed dock still exposes the deadline or latest announcement on hover', () => {
  const { api } = client();
  const t = api.makeT(key => api.zh[key]);
  const { data } = antigravityStatus();
  data.latestGlobal.announcedAt = '2026-10-21T08:00:00Z';
  const status = { entry: { data } };
  assert.match(api.dockSignal(status, t, now, 'zh-CN').detail, /暂无排期.*Gemini.*公告.*10\/21 16:00/);
  data.nextScheduled = { ...fixture.data.nextScheduled, scope: { modelScope: 'third_party' },
    scheduleConstraint: 'deadline', scheduleWindow: { startAt: '2026-10-22T14:00:00Z', endAt: '2026-10-22T15:00:00Z' } };
  assert.match(api.dockSignal(status, t, now, 'zh-CN').detail, /第三方模型.*最迟 今天 23:00.*≥86%/);
});

test('a second forecast posted after a same-day completion survives until its own deadline', () => {
  const { api } = client();
  const t = api.makeT(key => api.zh[key]);
  // Timeline from the 27 Dec Codex feed in Shanghai: 06:50 done,
  // a new post at 09:21, and a deadline of 08:00 the next day.
  const at = Date.parse('2026-12-27T04:00:00Z');
  const data = {
    timeZone: 'Asia/Shanghai',
    latestGlobal: { id: 'manual:1', signalId: 'completed', kind: 'reset_completed', resetType: 'global',
      completedAt: '2026-12-26T22:50:00Z', relatedRecordIds: ['1'], scope: { plans: ['all'] } },
    latestBanked: null,
    nextScheduled: { id: '2', signalId: 'pending', kind: 'reset_scheduled', resetType: 'global',
      scheduleState: 'pending', announcedAt: '2026-12-27T01:21:52Z', effectiveAt: '2026-12-28T00:00:00Z',
      scheduleConstraint: 'deadline', scope: { plans: ['plus'] }, confidence: 0.99 },
  };
  const signal = api.dockSignal({ entry: { data } }, t, at, 'zh-CN');
  assert.equal(signal.kind, 'forecast');
  assert.match(signal.detail, /Plus.*最迟 明天 08:00.*≥99%.*已重置/);
  assert.match(textOf(api.ResetSummary({ data, t, localeId: 'zh-CN', now: at })), /是.*Plus.*≥99%/);
  assert.equal(api.reportedVerdict(data, Date.parse('2026-12-28T00:00:01Z')).scheduled, false);
  data.latestGlobal.relatedRecordIds.push('2');
  assert.equal(api.reportedVerdict(data, at).scheduled, false);
});

test('assistive descriptions separate the daily answer from an unscored future schedule', () => {
  const { api } = client();
  const t = api.makeT(key => api.zh[key]);
  const { data } = structuredClone(fixture);
  data.nextScheduled.confidence = null;
  const label = api.ResetSummary({ data, t, localeId: 'zh-CN', now }).props['aria-label'];
  assert.match(label, /今天重置了吗？ 否.*预计下次重置.*明天/);
  assert.equal(label.match(/否/g).length, 1);
  assert.doesNotMatch(label, /%|接下来会重置吗/);
});

test('renewing notification permission preserves the other service preference', async () => {
  const permission = { current: 'granted', requests: 0 };
  const storage = new Map();
  const c = client({ storage, permission });
  c.api.feeds.codex.notices.set(true);
  c.api.feeds.antigravity.notices.set(true);
  permission.current = 'default';
  const control = c.api.NoticePermissionControl({ t, provider: c.api.PROVIDERS.antigravity });
  permission.current = 'granted';
  control.props.onClick();
  await flush();
  const next = client({ storage, permission });
  assert.ok(next.api.feeds.antigravity.notices.getSnapshot());
  assert.ok(next.api.feeds.codex.notices.getSnapshot());
});

test('a missing signal ID can fall back to a known post without masking a new signal', async () => {
  const storage = new Map();
  const notifications = [];
  const c = client({ storage, notifications });
  await c.api.ensureStatus('en', false);
  const event = antigravityStatus();
  c.respond(event);
  await c.api.ensureStatus('en', true);
  assert.equal(notifications.length, 1);
  delete event.data.latestGlobal.signalId;
  const next = client({ storage, notifications });
  next.respond(event);
  await next.api.ensureStatus('en', false);
  assert.equal(notifications.length, 1);
  event.data.latestGlobal.signalId = 'a-new-reset-on-the-same-post';
  await next.api.ensureStatus('en', true);
  assert.equal(notifications.length, 2);
});

test('the language setting for each feed outlives a dock remount on the page', async () => {
  const c = client();
  c.respond(antigravityStatus());
  const feed = c.api.feeds.antigravity;
  await feed.ensureStatus('zh-CN', true);
  c.api.chooseSource('antigravity');
  const toggle = descendants(c.renderDock()).find(n => n.props?.className === 'dcr-dock-button' &&
    n.props['data-provider'] === 'antigravity');
  toggle.props.onClick();
  const language = descendants(c.renderDock()).find(n => n.props?.className === 'dcr-post-language');
  language.props.onClick();
  assert.equal(feed.postLanguage.getSnapshot(), 'en');
  assert.equal(c.api.feeds.codex.postLanguage.getSnapshot(), null);
  assert.match(textOf(c.renderDock('zh-CN')), /Quota refresh/);
  assert.equal(c.requests.length, 1);
});
