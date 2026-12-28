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
  // Retain independent state for the dock, both panels and each disclosure.
  // Effects and DOM layout remain the responsibility of the host smoke tests.
  let mounted = new Map();
  let hooks;
  let cursor;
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
    createElement(tag, props, ...children) {
      // React uses key for identity and never passes it through component props.
      const { key, ...rest } = props || {};
      return { tag, key, props: rest, children: children.flat(Infinity) };
    },
    useState(initial) {
      const initialize = () => typeof initial === 'function' ? initial() : initial;
      if (!hooks) return [initialize(), () => {}];
      const slots = hooks;
      const index = cursor++;
      if (!(index in slots)) slots[index] = initialize();
      return [slots[index], value => {
        slots[index] = typeof value === 'function' ? value(slots[index]) : value;
      }];
    },
    useEffect() {},
    useLayoutEffect() {},
    useMemo: (fn) => fn(),
    useCallback: (fn) => fn,
    useRef: current => react.useState(() => ({ current }))[0],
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
    ResetSummary, ResetHistory, SourcePost, postSource, scopeDetails, dockSignal, eventLabel, PROVIDERS, orderedProviders, postTextParts, selectedPostPart, resetHappenedToday, reportedVerdict: typeof reportedVerdict === "function" ? reportedVerdict : undefined, resetCompletionTime,
    makeT, timeDescription, zoneLabel, NoticePermissionControl, todayCompletionKeys, todayCompletionEvents, todayCompletionCoverage,
    resetTypeOf, resetTypeLabelKey, completedTypeLabelKeys, resetNoticeTypeLabel, resetScopeLabel,
    feeds, ...feeds.codex, ResetRadarDock, en, zh };`);
  vm.runInContext(instrumented, context);
  return {
    api, moduleId, window, document, intervals, timeouts, requests, storageAccesses,
    notifications, permission, storage,
    renderDock(localeId = 'zh-CN') {
      const dictionary = localeId.startsWith('zh') ? api.zh : api.en;
      const locale = { subscribe: () => () => {}, getSnapshot: () => localeId };
      const next = new Map();
      const render = (node, path) => {
        if (node == null || typeof node !== 'object') return node;
        if (typeof node.tag === 'function') {
          const id = path + ':' + node.tag.name;
          hooks = mounted.get(id) || [];
          next.set(id, hooks);
          cursor = 0;
          const child = node.tag(node.props || {});
          hooks = undefined;
          return render(child, id);
        }
        const children = (node.children || []).map((child, index) =>
          render(child, path + '/' + (child?.key ?? index)));
        return { ...node, children };
      };
      const tree = render(react.createElement(api.ResetRadarDock, { locale, t: key => dictionary[key] }), 'root');
      mounted = next;
      return tree;
    },
    unmountDock() { mounted.clear(); },
    advance(ms) { clock += ms; },
    respond(value) { response = value; },
  };
}
const t = (key) => key;
function nodeText(node, visible) {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node !== 'object') return String(node);
  if (typeof node.tag === 'function') return nodeText(node.tag(node.props || {}), visible);
  if (visible && (node.props?.['aria-hidden'] || node.props?.hidden)) return '';
  return (node.children || []).map(child => nodeText(child, visible)).join(visible ? '' : ' ');
}
const textOf = node => nodeText(node, false);
const visibleText = node => nodeText(node, true);
const summaryText = (node) => [node.props?.['aria-label'], textOf(node)].filter(Boolean).join(' ');
const flush = () => new Promise((resolve) => setImmediate(resolve));
const descendants = (node) => {
  if (node == null || typeof node !== 'object') return [];
  if (typeof node.tag === 'function') return descendants(node.tag(node.props || {}));
  return [node, ...(node.children || []).flatMap(descendants)];
};
const withClass = (tree, cls) => descendants(tree).filter(node => node.props?.className?.split(' ').includes(cls));
const byClass = (tree, cls) => withClass(tree, cls)[0];
const dockButtons = tree => withClass(tree, 'dcr-dock-button');
const dockButton = (tree, provider) => dockButtons(tree).find(node => !provider || node.props['data-provider'] === provider);
const probabilityNode = button => byClass(button, 'dcr-chip-probability');
const hasCheck = button => !!byClass(button, 'dcr-check');
const dotOf = button => byClass(button, 'dcr-brand').props['data-dot'];
function assertHidden(node, hidden) {
  assert.equal(node.props['aria-hidden'], hidden);
  const element = {};
  node.props.ref(element);
  assert.equal(element.inert, hidden);
}
function activePanel(tree) {
  const panels = withClass(tree, 'dcr-content');
  assert.equal(panels.length, 2);
  const active = panels.filter(n => !n.props['aria-hidden']);
  assert.equal(active.length, 1);
  for (const panel of panels) {
    assertHidden(panel, panel !== active[0]);
    assert.equal(panel.props.tabIndex, panel === active[0] ? 0 : -1);
  }
  return active[0];
}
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

test('the compact dock exposes both summaries and displays only the rounded score', async () => {
  const c = client();
  await c.api.ensureStatus('zh-CN', false);
  for (const [localeId, title, description, other] of [
    ['zh-CN', '重置雷达', 'Codex 重置追踪状态', 'Antigravity 重置追踪状态'],
    ['en', 'Reset Radar', 'Codex reset status', 'Antigravity reset status'],
  ]) {
    const button = dockButton(c.renderDock(localeId));
    assert.equal(visibleText(button), '86%');
    assert.equal(visibleText(probabilityNode(button)), '86%');
    assert.equal(button.props['aria-label'], title + ' · Codex · 86%');
    assert.ok(button.props['aria-description'].startsWith(description));
    assert.ok(button.props['aria-description'].endsWith('86%'));
    assert.equal(button.props.title.split('\n')[0], button.props['aria-description']);
    assert.ok(button.props.title.split('\n')[1].startsWith(other));
    assert.doesNotMatch(button.props.title, /≥|Yes|已重置/);
    assert.equal(hasCheck(button), false);
    assert.equal(dotOf(button), undefined);
  }
});

test('the provider icon stays constant while its accessible description identifies each forecast type', async () => {
  const c = client();
  await c.api.ensureStatus('zh-CN', true);
  const icon = byClass(dockButton(c.renderDock()), 'dcr-brand');
  const path = descendants(icon).find(n => n.tag === 'path').props.d;
  for (const [resetType, label] of [
    ['global', '全局重置'],
    ['banked', '重置卡'],
    ['global_and_banked', '全局重置 + 重置卡'],
    ['mystery', '类型未知'],
  ]) {
    const value = structuredClone(fixture);
    value.data.nextScheduled.resetType = resetType;
    c.respond(value);
    await c.api.ensureStatus('zh-CN', true);
    const button = dockButton(c.renderDock());
    assert.equal(visibleText(button), '86%', resetType);
    assert.equal(descendants(button).find(n => n.tag === 'path').props.d, path);
    assert.equal(button.props['aria-description'].split(label).length, 2, resetType);
  }
});

test('all valid scores including zero round to integer percentages without implying completion', async () => {
  const c = client();
  for (const [confidence, expected] of [
    [0, '0%'], [0.01, '1%'], [0.67, '67%'], [0.79, '79%'], [0.794, '79%'],
    [0.145, '15%'], [0.285, '29%'], [0.565, '57%'], [0.575, '58%'],
    [0.795, '80%'], [0.8, '80%'], [0.93, '93%'], [1, '100%'],
  ]) {
    const value = structuredClone(fixture);
    value.data.nextScheduled.confidence = confidence;
    c.respond(value);
    await c.api.ensureStatus('zh-CN', true);
    const button = dockButton(c.renderDock());
    assert.equal(visibleText(button), expected);
    assert.equal(button.props['data-signal'], 'forecast');
    assert.equal(hasCheck(button), false);
    assert.equal(dotOf(button), undefined);
  }
});

test('only an unscored pending schedule gets a blue dot, never an expired or covered one', async () => {
  const c = client();
  assert.equal(dockButton(c.renderDock()).props['data-signal'], 'loading');
  const cases = [
    ['scheduled', data => { data.nextScheduled.confidence = null; }],
    ['scheduled', data => { delete data.nextScheduled.confidence; }],
    ['scheduled', data => { data.nextScheduled.confidence = 1.1; }],
    ['scheduled', data => { data.nextScheduled.confidence = -0.1; }],
    ['scheduled', data => { data.nextScheduled.confidence = '0.9'; }],
    ['idle', data => { data.nextScheduled = null; }],
    ['idle', data => { data.nextScheduled.scheduleState = 'elapsed'; }],
    ['idle', data => { data.nextScheduled.scheduleState = 'fulfilled'; }],
    ['idle', data => { data.nextScheduled.scheduleState = 'unknown'; }],
    ['idle', data => { data.nextScheduled.kind = 'reset_completed'; }],
    ['idle', data => { data.nextScheduled.effectiveAt = '2026-10-21T00:00:00Z'; data.nextScheduled.scheduleWindow = null; }],
    ['confirmed', data => { data.latestGlobal.completedAt = '2026-10-22T09:00:00Z'; }],
  ];
  for (const [kind, change] of cases) {
    const value = structuredClone(fixture);
    change(value.data);
    c.respond(value);
    await c.api.ensureStatus('zh-CN', true);
    const button = dockButton(c.renderDock());
    assert.equal(button.props['data-signal'], kind, String(change));
    assert.equal(visibleText(button), '');
    assert.equal(probabilityNode(button), undefined);
    assert.equal(dotOf(button), kind === 'scheduled' ? 'scheduled' : undefined);
    assert.equal(hasCheck(button), kind === 'confirmed');
    const description = { scheduled: '已排期', idle: '暂无排期', confirmed: '已重置' }[kind];
    assert.ok(button.props['aria-description'].includes(description));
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
  assert.equal(visibleText(dockButton(c.renderDock())), '86%');
  finish();
  await pending;
  unsubscribe();
  release();
  assert.deepEqual(labels, ['86%', '93%']);
});

test('failed refresh hides the dock probability until retry succeeds with a valid forecast', async () => {
  const c = client();
  const initial = structuredClone(fixture);
  initial.data.nextScheduled.confidence = 0.93;
  c.respond(initial);
  await c.api.ensureStatus('zh-CN', true);
  const labels = [];
  const unsubscribe = c.api.statusStore.subscribe(() => {
    const button = dockButton(c.renderDock());
    labels.push([button.props['data-signal'], visibleText(button)]);
  });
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
    ['forecast', '93%'], ['error', ''], ['error', ''], ['forecast', '99%'],
  ]);
});

test('failed refresh explicitly labels the affected provider', async () => {
  const c = client();
  c.respond(() => { throw new Error('offline'); });
  await c.api.ensureStatus('zh-CN', true);
  const failed = dockButton(c.renderDock());
  assert.equal(dotOf(failed), 'error');
  assert.match(failed.props['aria-description'], /^Codex .*加载失败/);
  assert.equal(visibleText(failed), '');
  c.respond(fixture);
  await c.api.ensureStatus('zh-CN', true);
  c.respond(() => { throw new Error('offline'); });
  await c.api.ensureStatus('zh-CN', true);
  c.advance(8 * 60 * 60 * 1000);
  const stale = dockButton(c.renderDock());
  assert.equal(dotOf(stale), 'error');
  assert.match(stale.props['aria-description'], /^Codex .*更新失败.*上次获取/);
  assert.equal(visibleText(stale), '');
  stale.props.onClick();
  const panel = activePanel(c.renderDock());
  assert.match(visibleText(panel), /更新失败.*上次获取/);
});

test('closed dock rechecks expired schedules with the current render time', async () => {
  const c = client();
  await c.api.ensureStatus('zh-CN', true);
  assert.equal(visibleText(dockButton(c.renderDock())), '86%');
  c.advance(8 * 60 * 60 * 1000);
  const button = dockButton(c.renderDock());
  assert.equal(button.props['data-signal'], 'idle');
  assert.equal(visibleText(button), '');
  assert.match(button.props['aria-description'], /暂无排期/);
  assert.equal(hasCheck(button), false);
  assert.equal(dotOf(button), undefined);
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
  assert.equal(button.props['aria-description'], 'Codex 重置追踪状态 · 预计重置 · 全局重置 · 明天 02:00 · 86%');
  assert.equal(button.props.title.split('\n')[0], button.props['aria-description']);
  assert.equal(descendants(button).some((node) => node.props?.className === 'dcr-unread-dot'), false);
});

test('reset completion raises one system notification and never repeats it on later polls', async () => {
  const c = client();
  await c.api.ensureStatus('zh-CN', true);
  assert.deepEqual(c.notifications, []);
  c.respond(completedToday());
  await c.api.ensureStatus('zh-CN', true);
  assert.equal(c.notifications.length, 1);
  assert.equal(c.notifications[0].title, 'Codex 已经重置（全局重置）');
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
  assert.deepEqual(reopened.notifications.map((notice) => notice.title), ['Codex 已经重置（全局重置）']);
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

test('local schedules shorten today to the clock and distinguish tomorrow across year boundaries', () => {
  const { api } = client();
  for (const [current, target, expected, description] of [
    ['2026-10-22T10:11:53Z', '2026-10-22T12:00:00Z', '20:00', '今天 20:00'],
    ['2026-10-22T10:11:53Z', '2026-10-22T16:01:00Z', '明天 00:01'],
    ['2026-10-22T10:11:53Z', '2026-10-23T16:01:00Z', '10月24日 00:01'],
    ['2026-12-31T15:59:00Z', '2026-12-31T16:01:00Z', '明天 00:01'],
  ]) {
    const data = structuredClone(fixture.data);
    data.nextScheduled.scheduleWindow = null;
    data.nextScheduled.effectiveAt = target;
    const tree = api.ResetSummary({ data, t: (key) => api.zh[key], localeId: 'zh-CN', now: Date.parse(current) });
    const time = descendants(tree).find((node) => node.tag === 'time' && node.props.dateTime === target);
    assert.equal(visibleText(time), expected, `${current} → ${target}`);
    assert.ok(tree.props['aria-label'].includes(description || expected));
  }
});

test('captured Day 17 forecast never reads as a completed reset', () => {
  const { api } = client();
  assert.equal(api.resetHappenedToday(fixture.data, now), false);
  const rendered = summaryText(api.ResetSummary({ data: fixture.data, t, localeId: 'zh-CN', now }));
  assert.match(rendered, /nextScheduleLabel/);
  assert.match(rendered, /86%/);
  assert.doesNotMatch(rendered, /≥/);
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

test('reported probability has no invented threshold and preserves exact 100%', () => {
  const { api } = client();
  const data = structuredClone(fixture.data);
  for (const [confidence, expected] of [[0, '0%'], [0.8, '80%'], [0.65, '65%'], [1, '100%']]) {
    data.nextScheduled.confidence = confidence;
    const rendered = summaryText(api.ResetSummary({ data, t, localeId: 'en', now }));
    assert.ok(rendered.includes(expected));
    assert.doesNotMatch(rendered, /≥/);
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
  assert.match(rendered, /bankedToday/);
  assert.doesNotMatch(rendered, /todayQuestion todayYes/);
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
  // The synthetic completion is for today's joint schedule. The original
  // fixture's banked links describe an unrelated October 8 announcement.
  partial.data.latestBanked.relatedRecordIds = [partial.data.nextScheduled.id];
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
  assert.match(rendered, /全局重置 \+ 重置卡/);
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
  assert.deepEqual(c.notifications.map((notice) => notice.title), ['Codex 已经重置（全局重置）']);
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
    'Codex 已经重置（全局重置）', 'Codex 已发放重置卡',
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
  assert.deepEqual(c.notifications.map((notice) => notice.title), ['Codex 已经重置（全局重置 + 重置卡）']);
});

test('compact history sorts by completion time and keeps both accessible type labels', () => {
  const { api } = client();
  const value = structuredClone(fixture);
  value.data.nextScheduled = null;
  value.data.latestGlobal.completedAt = '2026-10-22T08:00:00Z';
  const tree = api.ResetHistory({ data: value.data, t: (key) => api.zh[key], localeId: 'zh-CN', now });
  const rows = descendants(tree).filter(n => n.props?.className === 'dcr-summary-latest');
  assert.equal(rows.length, 2);
  assert.match(rows[0].props['aria-description'], /最近全局重置/);
  assert.match(rows[1].props['aria-description'], /最近重置卡/);
  assert.ok(rows.every(row => descendants(row).some(n => n.tag === 'time')));
  assert.doesNotMatch(visibleText(tree), /最近全局重置|全局重置 \+ 重置卡/);
  value.data.latestBanked.completedAt = '2026-10-22T09:00:00Z';
  const reversed = api.ResetHistory({ data: value.data, t: (key) => api.zh[key], localeId: 'zh-CN', now });
  const reversedRows = descendants(reversed).filter(n => n.props?.className === 'dcr-summary-latest');
  assert.match(reversedRows[0].props['aria-description'], /最近重置卡/);
  assert.match(reversedRows[1].props['aria-description'], /最近全局重置/);
  for (const field of ['completedAt', 'effectiveAt', 'announcedAt']) {
    value.data.latestGlobal[field] = 'invalid time';
  }
  const undated = api.ResetHistory({ data: value.data, t: (key) => api.zh[key], localeId: 'zh-CN', now });
  const undatedRows = descendants(undated).filter(n => n.props?.className === 'dcr-summary-latest');
  assert.match(undatedRows[0].props['aria-description'], /最近重置卡/);
  assert.match(textOf(undatedRows[1]), /时间未知/);
  const joint = {...value.data.latestGlobal, resetType: 'global_and_banked'};
  value.data.latestGlobal = joint;
  value.data.latestBanked = structuredClone(joint);
  const joined = api.ResetHistory({ data: value.data, t: (key) => api.zh[key], localeId: 'zh-CN', now });
  const joinedRows = descendants(joined).filter(n => n.props?.className === 'dcr-summary-latest');
  assert.equal(joinedRows.length, 1);
  assert.ok(joinedRows.every(row => row.props.title.includes('全局重置 + 重置卡')));
});

test('one accessible status button follows the open face even with two live signals', async () => {
  for (const [localeId, title] of [['zh-CN', '重置雷达'], ['en', 'Reset Radar']]) {
    const c = client();
    await loadFeeds(c, fixture, antigravityStatus());
    const render = () => c.renderDock(localeId);
    const paths = [];
    dockButton(render()).props.onClick();
    for (const id of ['antigravity', 'codex']) {
      const tree = render();
      const docks = withClass(tree, 'dcr-dock');
      assert.equal(docks.length, 1);
      const controls = dockButtons(docks[0]);
      assert.equal(controls.length, 1);
      const [button] = controls;
      assert.equal(button.tag, 'button');
      assert.equal(button.props.type, 'button');
      assert.equal(button.props.tabIndex ?? 0, 0);
      assert.equal(button.props['aria-haspopup'], 'dialog');
      assert.equal(button.props['aria-expanded'], true);
      assert.ok(button.props['aria-label'].startsWith(title));
      assert.equal(button.props['data-provider'], id);
      assert.equal(activePanel(tree).props['data-provider'], id);
      assert.equal(withClass(button, 'dcr-brand').length, 1);
      assert.equal(byClass(button, 'dcr-brand').props['data-brand'], id);
      paths.push(descendants(button).find(n => n.tag === 'path').props.d);
      byClass(tree, 'dcr-provider-switch').props.onClick();
    }
    assert.notEqual(...paths);
  }
});

test('the primary heading explicitly reports no completion despite a future forecast', () => {
  const { api } = client();
  const tree = api.ResetSummary({data: fixture.data, t: (key) => api.zh[key], localeId: 'zh-CN', now});
  const forecast = descendants(tree).find(n => n.props?.className === 'dcr-forecast');
  const answer = descendants(forecast).find(n => n.props?.className === 'dcr-reset-state');
  assert.equal(textOf(answer), '今天尚未重置');
  assert.match(tree.props['aria-label'], /今天重置了吗？ 否/);
  const heading = descendants(forecast).find(n => n.tag === 'h3');
  assert.equal(visibleText(heading), '今天尚未重置');
  assert.equal(descendants(forecast).some(n => n.tag === 'svg'), false);
  const outlook = byClass(tree, 'dcr-outlook');
  assert.match(visibleText(outlook), /明天 02:00/);
  assert.equal(visibleText(byClass(outlook, 'dcr-forecast-probability')), '86%');
});

test('the primary heading shows the confirmed reset type in both languages', () => {
  const { api } = client();
  for (const [slot, type, forecastType, zhType, enType] of [
    ['latestBanked', 'banked', 'global', '重置卡', 'Banked reset'],
    ['latestGlobal', 'global', 'banked', '全局重置', 'Global reset'],
    ['latestGlobal', 'global_and_banked', 'global_and_banked', '全局重置 + 重置卡', 'Global + Banked reset'],
    ['latestGlobal', 'future_type', 'global', '类型未知', 'Unknown type'],
  ]) {
    const value = completeTodaySlot(slot, type);
    value.data.nextScheduled.resetType = forecastType;
    for (const [localeId, messages, expected, typeLabel] of [['zh-CN', api.zh, '今天已重置', zhType], ['en', api.en, 'Reset today', enType]]) {
      const tree = api.ResetSummary({data: value.data, t: (key) => messages[key], localeId, now});
      const heading = descendants(tree).find(n => n.tag === 'h3');
      const answer = descendants(heading).find(n => n.props?.className === 'dcr-reset-state');
      assert.equal(textOf(answer), type === 'banked' ? messages.bankedToday : expected);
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
  assert.equal(textOf(answer), '无法确认');
  assert.equal(visibleText(heading), '无法确认');
  assert.match(tree.props['aria-label'], /今天重置了吗？ 无法确认/);
  assert.equal(visibleText(byClass(tree, 'dcr-forecast-probability')), '86%');
});

test('a source post renders one language and offers a single button for the other', () => {
  const { api } = client();
  for (const [localeId, expected, switchLabel] of [
    ['zh-CN', fixture.data.nextScheduled.translatedText, '查看原文'],
    ['en', fixture.data.nextScheduled.text, 'Show translation'],
  ]) {
    const post = api.SourcePost({data: fixture.data, localeId, t: (key) => (localeId === 'en' ? api.en : api.zh)[key]});
    assert.equal(post.tag, 'article');
    const source = descendants(post).find(n => n.tag === 'a');
    assert.equal(source.props.href, fixture.data.nextScheduled.source.url);
    const paragraphs = descendants(post).filter(n => n.props?.className === 'dcr-post-text');
    assert.equal(paragraphs.length, 1);
    assert.equal(paragraphs[0].props.lang, localeId);
    assert.equal(textOf(paragraphs[0]), expected);
    const controls = descendants(post).filter(n => n.props?.className === 'dcr-post-language');
    assert.equal(controls.length, 1);
    assert.equal(controls[0].props['aria-label'], switchLabel);
    assert.equal(visibleText(controls[0]), '');
    assert.equal(descendants(controls[0]).filter(n => n.tag === 'svg').length, 1);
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
const featuredPost = tree => byClass(activePanel(tree), 'dcr-source-post');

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
    ['zh-CN', announcement.translatedText, '查看原文'],
    ['en', announcement.text, 'Show translation'],
  ]) {
    const post = featuredPost(c.renderDock(localeId));
    const nodes = descendants(post);
    assert.equal(textOf(nodes.find(n => n.props?.className === 'dcr-post-text')), message);
    assert.equal(nodes.find(n => n.tag === 'a').props.href, announcement.source.url);
    assert.equal(nodes.find(n => n.tag === 'time').props.dateTime, announcement.announcedAt);
    assert.deepEqual(withClass(post, 'dcr-post-language').map(n => n.props['aria-label']), [other]);
  }
  assert.equal(c.requests.length, 2);
  const recordsUrl = new URL(c.requests[1].url);
  assert.equal(recordsUrl.pathname, '/openapi/v1/records');
  assert.equal(recordsUrl.searchParams.get('kind'), 'reset_scheduled');
  assert.equal(recordsUrl.searchParams.get('lang'), 'zh-CN');
  const tree = activePanel(c.renderDock());
  assert.equal(textOf(byClass(tree, 'dcr-reset-state')), '今天已发放重置卡');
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
  const english = descendants(post).find(n => n.props?.className === 'dcr-post-language' && n.props['aria-label'] === 'showOriginal');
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

async function loadFeeds(c, codex, antigravity) {
  c.respond(url => jsonResponse(new URL(url).hostname === 'agyreset.com' ? antigravity : codex));
  await Promise.all(Object.values(c.api.feeds).map(feed => feed.ensureStatus('zh-CN', true)));
}

function snapshot(nextScheduled = null) {
  return { ok: true, data: { latestGlobal: null, latestBanked: null, nextScheduled } };
}

function scheduledToday(confidence, changes = {}) {
  return snapshot({ ...fixture.data.nextScheduled, effectiveAt: '2026-10-22T12:00:00Z',
    scheduleWindow: null, confidence, ...changes });
}

test('the one status slot defaults to the highest displayed probability today, including zero and rounded ties', async () => {
  for (const [codex, agy, expected] of [
    [scheduledToday(.95), scheduledToday(.72), [['codex', '95%'], ['antigravity', '72%']]],
    [scheduledToday(.724), scheduledToday(.716), [['antigravity', '72%'], ['codex', '72%']]],
    [scheduledToday(0), antigravityStatus(), [['codex', '0%'], ['antigravity', '', true]]],
    [scheduledToday(0), scheduledToday(null), [['codex', '0%'], ['antigravity', '', false, 'scheduled']]],
  ]) {
    const c = client();
    await loadFeeds(c, codex, agy);
    for (const [id, score, check = false, dot] of expected) {
      const tree = c.renderDock();
      assert.equal(dockButtons(tree).length, 1);
      const button = dockButton(tree);
      assert.equal(button.props['data-provider'], id);
      assert.equal(visibleText(button), score);
      assert.equal(hasCheck(button), check);
      assert.equal(dotOf(button), dot);
      if (!button.props['aria-expanded']) button.props.onClick();
      byClass(c.renderDock(), 'dcr-provider-switch').props.onClick();
    }
    assert.equal(c.requests.length, 2);
  }
});

test('the date window starts today even when its exclusive end is tomorrow', async () => {
  const c = client();
  const codex = scheduledToday(.5, { schedulePrecision: 'date', scheduleConstraint: 'deadline',
    scheduleWindow: { startAt: '2026-10-21T16:00:00Z', endAt: '2026-10-22T16:00:00Z' } });
  await loadFeeds(c, codex, antigravityStatus());
  assert.equal(dockButton(c.renderDock()).props['data-provider'], 'codex');
  c.advance(6 * 60 * 60 * 1000);
  assert.equal(dockButton(c.renderDock()).props['data-provider'], 'antigravity');
  assert.equal(dockButtons(c.renderDock()).length, 1);
  assert.equal(hasCheck(dockButton(c.renderDock())), false);
});

test('same-day messages and completions share a tier ahead of older future schedules', async () => {
  const c = client();
  const providers = () => dockButtons(c.renderDock()).map(n => n.props['data-provider']);
  const future = snapshot({ ...fixture.data.nextScheduled, announcedAt: '2026-10-21T06:00:00Z' });
  const completed = completedToday();
  completed.data.nextScheduled = null;
  await loadFeeds(c, completed, future);
  assert.deepEqual(providers(), ['codex']);
  await loadFeeds(c, completed, antigravityStatus());
  assert.deepEqual(providers(), ['antigravity']);
  await loadFeeds(c, fixture, future);
  assert.deepEqual(providers(), ['codex']);
  for (const effectiveAt of [null, 'invalid']) {
    const undated = scheduledToday(.95, { effectiveAt });
    await loadFeeds(c, undated, scheduledToday(.12));
    assert.deepEqual(providers(), ['antigravity']);
    assert.match(dockButton(c.renderDock()).props.title, /Codex .*95%/);
    await loadFeeds(c, undated, future);
    assert.deepEqual(providers(), ['codex']);
  }
});

test('unlinked signals of the same scope may be scheduled and completed independently', async () => {
  const c = client();
  const pending = scheduledToday(.86, { id: '2', signalId: 'separate', scope: { plans: ['pro'] } });
  const completed = { ...completedToday().data.latestGlobal, id: '1', signalId: 'done',
    relatedRecordIds: [], scope: { plans: ['pro'] } };
  pending.data.latestGlobal = completed;
  await loadFeeds(c, pending, antigravityStatus());
  const button = dockButton(c.renderDock());
  assert.equal(button.props['data-provider'], 'codex');
  assert.equal(visibleText(button), '86%');
  assert.equal(hasCheck(button), true);
  completed.relatedRecordIds.push('2');
  assert.equal(c.api.reportedVerdict(pending.data, now).scheduled, false);
  completed.relatedRecordIds = [];
  pending.data.nextScheduled.completionRecordId = '1';
  assert.equal(c.api.reportedVerdict(pending.data, now).scheduled, false);
});

test('a reset card has a specific accessible name even alongside a pending forecast', async () => {
  const c = client();
  const value = scheduledToday(.87);
  value.data.latestBanked = { ...fixture.data.latestBanked, completedAt: '2026-10-22T09:30:00Z' };
  for (const score of ['87%', '']) {
    await loadFeeds(c, value, snapshot());
    const button = dockButton(c.renderDock());
    assert.match(button.props['aria-label'], /今天已发放重置卡/);
    assert.doesNotMatch(button.props['aria-label'], /已重置/);
    assert.equal(visibleText(button), score);
    value.data.nextScheduled = null;
  }
});

test('a fresh leading service never interrupts reading, reopening follows the updated order', async () => {
  const c = client();
  await loadFeeds(c, scheduledToday(.95), scheduledToday(.72));
  dockButton(c.renderDock()).props.onClick();
  assert.equal(activePanel(c.renderDock()).props['data-provider'], 'codex');
  await loadFeeds(c, scheduledToday(.72), scheduledToday(.95));
  assert.equal(dockButton(c.renderDock()).props['data-provider'], 'codex');
  assert.equal(visibleText(dockButton(c.renderDock())), '72%');
  assert.match(dockButton(c.renderDock()).props.title, /Antigravity .*95%/);
  assert.equal(activePanel(c.renderDock()).props['data-provider'], 'codex');
  dockButton(c.renderDock(), 'codex').props.onClick();
  assert.equal(byClass(c.renderDock(), 'dcr-card'), undefined);
  dockButton(c.renderDock()).props.onClick();
  assert.equal(activePanel(c.renderDock()).props['data-provider'], 'antigravity');
});

test('the visible post follows the answer and precedes both history rows', async () => {
  const c = client();
  await loadFeeds(c, fixture, snapshot());
  dockButton(c.renderDock()).props.onClick();
  const panel = activePanel(c.renderDock());
  const nodes = descendants(panel);
  const pos = cls => nodes.indexOf(byClass(panel, cls));
  assert.ok(pos('dcr-status-line') >= 0 && pos('dcr-status-line') < pos('dcr-source-post'));
  assert.ok(pos('dcr-source-post') < pos('dcr-recent'));
  assert.match(visibleText(byClass(panel, 'dcr-reset-state')), /今天尚未重置/);
  assert.match(visibleText(byClass(panel, 'dcr-post-text')), /重置日/);
  assert.equal(byClass(panel, 'dcr-post-author').tag, 'a');
  assert.equal(visibleText(byClass(panel, 'dcr-post-language')), '');
  assert.deepEqual(withClass(panel, 'dcr-recent-kind').map(visibleText), ['全局重置', '重置卡']);
});

test('a quiet dock follows the switch until news arrives, then restores the default order', async () => {
  const c = client();
  const providers = () => dockButtons(c.renderDock()).map(n => n.props['data-provider']);
  await loadFeeds(c, snapshot(), snapshot());
  assert.deepEqual(providers(), ['antigravity']);
  const initial = dockButton(c.renderDock());
  assert.equal(visibleText(initial), '');
  assert.equal(dotOf(initial), undefined);
  assert.equal(hasCheck(initial), false);
  assert.match(initial.props.title, /Antigravity .*暂无排期\nCodex .*暂无排期/);
  initial.props.onClick();
  assert.equal(activePanel(c.renderDock()).props['data-provider'], 'antigravity');
  byClass(c.renderDock(), 'dcr-provider-switch').props.onClick();
  assert.equal(activePanel(c.renderDock()).props['data-provider'], 'codex');
  assert.deepEqual(providers(), ['codex']);
  assert.equal(dockButton(c.renderDock()).props['aria-expanded'], true);
  dockButton(c.renderDock()).props.onClick();
  assert.equal(byClass(c.renderDock(), 'dcr-card'), undefined);
  assert.deepEqual(providers(), ['codex']);
  await loadFeeds(c, snapshot(), snapshot());
  assert.deepEqual(providers(), ['codex']);
  await loadFeeds(c, snapshot(), antigravityStatus());
  assert.deepEqual(providers(), ['antigravity']);
  await loadFeeds(c, fixture, snapshot());
  assert.deepEqual(providers(), ['codex']);
  await loadFeeds(c, snapshot(), antigravityStatus());
  assert.deepEqual(providers(), ['antigravity']);
  assert.equal(hasCheck(dockButton(c.renderDock())), true);
  await loadFeeds(c, snapshot(), snapshot());
  assert.deepEqual(providers(), ['antigravity']);
});

test('one keyboard button switches in ranked order without a tab strip', async () => {
  const c = client();
  await loadFeeds(c, fixture, snapshot());
  dockButton(c.renderDock()).props.onClick();
  for (const [key, provider] of [
    ['ArrowRight', 'antigravity'], ['ArrowLeft', 'codex'], ['End', 'antigravity'], ['Home', 'codex'],
  ]) {
    const before = c.renderDock();
    const controls = withClass(before, 'dcr-provider-switch');
    assert.equal(controls.length, 1);
    assert.equal(controls[0].tag, 'button');
    assert.equal(controls[0].props['data-target'], provider);
    assert.match(controls[0].props['aria-label'], new RegExp(provider, 'i'));
    assert.ok(!descendants(before).some(n => ['tab', 'tablist', 'tabpanel'].includes(n.props?.role)));
    let prevented = false;
    controls[0].props.onKeyDown({ key, preventDefault() { prevented = true; }, stopPropagation() {} });
    assert.equal(prevented, true);
    const tree = c.renderDock();
    assert.equal(activePanel(tree).props['data-provider'], provider);
    const buttons = dockButtons(tree);
    assert.deepEqual(buttons.map(n => n.props['data-provider']), [provider]);
    assert.deepEqual(buttons.filter(n => n.props['aria-expanded']).map(n => n.props['data-provider']), [provider]);
    assert.equal(byClass(tree, 'dcr-source-link').props.href, c.api.PROVIDERS[provider].site + '/zh/');
  }
  assert.equal(c.requests.length, 2);
});

test('the current icon, tooltip, focus target and signal stay together through switch, close and reopen', async () => {
  for (const other of [scheduledToday(.99), scheduledToday(null), antigravityStatus()]) {
    const c = client();
    await loadFeeds(c, other, snapshot());
    const button = id => dockButton(c.renderDock(), id);
    const signal = id => [visibleText(button(id)), hasCheck(button(id)), dotOf(button(id))];
    const original = signal('codex');
    button('codex').props.onClick({ detail: 1 });
    byClass(c.renderDock(), 'dcr-provider-switch').props.onClick();
    assert.equal(button('codex'), undefined);
    assert.deepEqual(signal('antigravity'), ['', false, undefined]);
    assert.equal(button('antigravity').props['aria-expanded'], true);
    assert.match(button('antigravity').props.title, /^Antigravity .*暂无排期\nCodex /);
    assert.equal(button('antigravity').props['aria-controls'], byClass(c.renderDock(), 'dcr-card').props.id);
    assert.equal(byClass(button('antigravity'), 'dcr-brand').props['data-brand'], 'antigravity');
    button('antigravity').props.onClick();
    await loadFeeds(c, structuredClone(other), snapshot());
    assert.equal(dockButton(c.renderDock()).props['data-provider'], 'antigravity');
    assert.equal(button('codex'), undefined);
    c.unmountDock();
    button('antigravity').props.onClick();
    assert.equal(activePanel(c.renderDock()).props['data-provider'], 'antigravity');
    byClass(c.renderDock(), 'dcr-provider-switch').props.onClick();
    assert.equal(activePanel(c.renderDock()).props['data-provider'], 'codex');
    assert.equal(dockButtons(c.renderDock()).length, 1);
    assert.deepEqual(signal('codex'), original);
  }
});

test('an identical refresh, translation or outage keeps the choice until the forecast window moves', async () => {
  const c = client();
  const scheduled = scheduledToday(.99, { scheduleWindow: {
    startAt: '2026-10-22T11:00:00Z', endAt: '2026-10-22T12:00:00Z',
  } });
  await loadFeeds(c, scheduled, snapshot());
  const button = () => dockButton(c.renderDock());
  button().props.onClick();
  byClass(c.renderDock(), 'dcr-provider-switch').props.onClick();
  button().props.onClick();
  c.respond(() => { throw new Error('offline'); });
  await c.api.feeds.antigravity.ensureStatus('zh-CN', true);
  assert.equal(button().props['data-provider'], 'antigravity');
  assert.equal(dotOf(button()), 'error');
  assert.equal(visibleText(button()), '');
  const update = structuredClone(scheduled);
  update.data.nextScheduled.translatedText = '更新的翻译';
  await loadFeeds(c, update, snapshot());
  assert.equal(button().props['data-provider'], 'antigravity');
  assert.equal(dotOf(button()), undefined);
  update.data.nextScheduled.scheduleWindow.endAt = '2026-10-22T13:00:00Z';
  await loadFeeds(c, update, snapshot());
  assert.equal(button().props['data-provider'], 'codex');
  assert.equal(visibleText(button()), '99%');
});

test('a slow first reply cannot undo a switch to the still-loading service', async () => {
  const c = client();
  c.respond(scheduledToday(.95));
  await c.api.feeds.codex.ensureStatus('zh-CN', true);
  dockButton(c.renderDock(), 'codex').props.onClick();
  byClass(c.renderDock(), 'dcr-provider-switch').props.onClick();
  assert.equal(dockButton(c.renderDock()).props['data-signal'], 'loading');
  c.respond(snapshot());
  await c.api.feeds.antigravity.ensureStatus('zh-CN', true);
  dockButton(c.renderDock(), 'antigravity').props.onClick();
  c.unmountDock();
  assert.equal(dockButton(c.renderDock()).props['data-provider'], 'antigravity');
  assert.equal(dockButton(c.renderDock()).props['data-signal'], 'idle');
});

test('deadline, precision and scope changes restore priority, hidden confidence edits do not', async () => {
  for (const change of [{ scheduleConstraint: null }, { schedulePrecision: 'date' },
    { scope: { plans: ['pro'] } }, { scope: { modelScope: 'gemini' } }]) {
    const c = client();
    const codex = scheduledToday(.951, { scheduleConstraint: 'deadline', schedulePrecision: 'datetime',
      scope: { plans: ['plus'] }, scheduleWindow: {
        startAt: '2026-10-22T12:00:00Z', endAt: '2026-10-22T17:00:00Z',
      } });
    codex.data.latestGlobal = structuredClone(fixture.data.latestGlobal);
    await loadFeeds(c, codex, snapshot());
    dockButton(c.renderDock(), 'codex').props.onClick();
    byClass(c.renderDock(), 'dcr-provider-switch').props.onClick();
    dockButton(c.renderDock(), 'antigravity').props.onClick();
    const edited = structuredClone(codex);
    edited.data.latestGlobal.confidence = .5;
    edited.data.nextScheduled.confidence = .954;
    await loadFeeds(c, edited, snapshot());
    assert.equal(dockButton(c.renderDock()).props['data-provider'], 'antigravity');
    Object.assign(edited.data.nextScheduled, change);
    await loadFeeds(c, edited, snapshot());
    assert.equal(dockButton(c.renderDock()).props['data-provider'], 'codex');
    assert.equal(visibleText(dockButton(c.renderDock())), '95%');
  }
});

test('a new bulletin, probability change or midnight retires the manual selection without interrupting reading', async () => {
  for (const change of ['bulletin', 'score', 'day']) {
    const c = client();
    await loadFeeds(c, change === 'day' ? snapshot() : scheduledToday(.95), snapshot());
    dockButton(c.renderDock()).props.onClick();
    byClass(c.renderDock(), 'dcr-provider-switch').props.onClick();
    const manual = change === 'day' ? 'codex' : 'antigravity';
    if (change === 'day') c.advance(24 * 3600 * 1000);
    else await loadFeeds(c, change === 'score' ? scheduledToday(.7) : scheduledToday(.95, { id: 'new-post' }), snapshot());
    assert.equal(activePanel(c.renderDock()).props['data-provider'], manual);
    assert.equal(dockButton(c.renderDock(), manual).props['aria-expanded'], true);
    dockButton(c.renderDock(), manual).props.onClick();
    assert.equal(byClass(c.renderDock(), 'dcr-card'), undefined);
    assert.equal(dockButtons(c.renderDock()).length, 1);
    assert.equal(dockButton(c.renderDock()).props['data-provider'], change === 'day' ? 'antigravity' : 'codex');
  }
});

test('the switch previews only the destination under a pointer and clears the caption on activation', async () => {
  const c = client();
  await loadFeeds(c, fixture, snapshot());
  dockButton(c.renderDock()).props.onClick();
  const button = () => byClass(c.renderDock(), 'dcr-provider-switch');
  const caption = () => textOf(byClass(button(), 'dcr-switch-label'));
  const previewing = () => button().props['data-peek'];
  assert.equal(previewing(), false);
  assert.equal(caption(), 'Antigravity');
  assert.equal(byClass(button(), 'dcr-loop'), undefined);
  assert.equal(byClass(button(), 'dcr-switch-face').props['aria-hidden'], true);
  assert.match(button().props['aria-label'], /切换到 Antigravity/);
  const blocked = [];
  for (const index of [0, 1, 2]) {
    button().props.onMouseDown({ button: index, preventDefault: () => blocked.push(index) });
  }
  assert.deepEqual(blocked, [0]);
  button().props.onPointerEnter({ pointerType: 'touch' });
  assert.equal(previewing(), false);
  button().props.onPointerEnter({ pointerType: 'mouse' });
  assert.equal(previewing(), true);
  button().props.onPointerLeave();
  assert.equal(previewing(), false);
  button().props.onPointerEnter({ pointerType: 'mouse' });
  button().props.onClick();
  assert.equal(caption(), 'Codex');
  assert.equal(previewing(), false);
  button().props.onPointerEnter({ pointerType: 'pen' });
  assert.equal(previewing(), true);
  button().props.onKeyDown({ key: 'ArrowLeft', preventDefault() {}, stopPropagation() {} });
  assert.equal(caption(), 'Antigravity');
  assert.equal(previewing(), false);
  assert.equal(c.requests.length, 2);
});

test('two later forecasts stay separate and use alphabetical order, even after switching or losing one feed', async () => {
  const c = client();
  const codex = snapshot({ ...fixture.data.nextScheduled, confidence: 0.156 });
  const agy = snapshot({ ...fixture.data.nextScheduled, confidence: 0.672,
    effectiveAt: '2026-10-25T02:00:00Z', scheduleWindow: null });
  await loadFeeds(c, codex, agy);
  const scores = () => dockButtons(c.renderDock()).map(n => [n.props['data-provider'], visibleText(n)]);
  assert.deepEqual(scores(), [['antigravity', '67%']]);
  dockButton(c.renderDock()).props.onClick();
  for (const id of ['antigravity', 'codex']) {
    if (id === 'codex') byClass(c.renderDock(), 'dcr-provider-switch').props.onClick();
    const panel = activePanel(c.renderDock());
    assert.equal(panel.props['data-provider'], id);
    const score = id === 'codex' ? '16%' : '67%';
    assert.equal(visibleText(byClass(panel, 'dcr-forecast-probability')), score);
    assert.deepEqual(scores(), [[id, score]]);
  }
  c.respond(() => { throw new Error('Codex offline'); });
  await c.api.feeds.codex.ensureStatus('zh-CN', true);
  assert.deepEqual(scores(), [['codex', '']]);
  const failed = dockButton(c.renderDock(), 'codex');
  assert.equal(failed.props['aria-expanded'], true);
  assert.equal(dotOf(failed), 'error');
  assert.match(failed.props.title, /Codex .*更新失败.*\nAntigravity .*67%/);
  assert.doesNotMatch(failed.props.title, /16%/);
  assert.match(visibleText(activePanel(c.renderDock())), /更新失败.*上次获取/);
  byClass(c.renderDock(), 'dcr-provider-switch').props.onClick();
  assert.deepEqual(scores(), [['antigravity', '67%']]);
});

test('an undated pending reset still shows its score or a dot, never a fabricated time', async () => {
  const c = client();
  for (const [effectiveAt, confidence, score] of [[null, 0.39, '39%'], ['invalid', 0, '0%'], [null, null, '']]) {
    const agy = snapshot({ ...fixture.data.nextScheduled, effectiveAt, scheduleWindow: null, confidence });
    await loadFeeds(c, snapshot(), agy);
    const buttons = dockButtons(c.renderDock());
    assert.equal(buttons.length, 1);
    const [button] = buttons;
    assert.equal(button.props['data-provider'], 'antigravity');
    assert.equal(visibleText(button), score);
    assert.equal(dotOf(button), score ? undefined : 'scheduled');
    assert.match(button.props['aria-description'], /排期时间未知/);
    button.props.onClick();
    const outlook = byClass(activePanel(c.renderDock()), 'dcr-outlook');
    assert.match(visibleText(outlook), /排期时间未知/);
    assert.equal(visibleText(byClass(outlook, 'dcr-forecast-probability')), score);
    assert.equal(descendants(outlook).some(n => n.tag === 'time'), false);
    dockButton(c.renderDock()).props.onClick();
  }
});

test('undated schedules accept legacy missing states but reject explicitly inactive states', async () => {
  const c = client();
  for (const state of [undefined, null, 'pending', 'elapsed', 'fulfilled', 'withdrawn', 'unknown']) {
    const next = { ...fixture.data.nextScheduled, confidence: 0.42, effectiveAt: null, scheduleWindow: null };
    if (state === undefined) delete next.scheduleState;
    else next.scheduleState = state;
    await loadFeeds(c, snapshot(next), snapshot());
    const button = dockButton(c.renderDock());
    const active = state == null || state === 'pending';
    assert.equal(button.props['data-signal'], active ? 'forecast' : 'idle', String(state));
    assert.equal(visibleText(button), active ? '42%' : '', String(state));
    assert.equal(dotOf(button), undefined);
    assert.equal(hasCheck(button), false);
    assert.match(button.props['aria-description'], active ? /排期时间未知.*42%/ : /暂无排期/);
    button.props.onClick();
    const outlook = byClass(activePanel(c.renderDock()), 'dcr-outlook');
    assert.match(visibleText(outlook), active ? /排期时间未知.*42%/ : /^暂无排期$/);
    dockButton(c.renderDock()).props.onClick();
  }
});

test('an expired forecast disappears independently while a later unscored reset stays actionable', async () => {
  const c = client();
  const agy = snapshot({ ...fixture.data.nextScheduled, confidence: null,
    effectiveAt: '2026-10-23T18:00:00Z', scheduleWindow: null });
  await loadFeeds(c, fixture, agy);
  assert.deepEqual(dockButtons(c.renderDock()).map(n => n.props['data-signal']), ['scheduled']);
  assert.match(dockButton(c.renderDock()).props.title, /Codex .*86%/);
  c.advance(8 * 3600000);
  const remaining = dockButtons(c.renderDock());
  assert.deepEqual(remaining.map(n => n.props['data-provider']), ['antigravity']);
  assert.equal(dotOf(remaining[0]), 'scheduled');
  assert.doesNotMatch(remaining[0].props.title, /%|已重置/);
  c.advance(24 * 3600000);
  const idle = dockButtons(c.renderDock());
  assert.equal(idle.length, 1);
  assert.equal(idle[0].props['data-signal'], 'idle');
  assert.equal(dotOf(idle[0]), undefined);
  assert.equal(hasCheck(idle[0]), false);
});

test('the menu uses labeled local time with precise UTC tooltips and no time switch', async () => {
  const c = client();
  await loadFeeds(c, fixture, snapshot());
  dockButton(c.renderDock()).props.onClick();
  const menu = c.renderDock();
  const face = activePanel(menu);
  assert.equal(byClass(menu, 'dcr-time-toggle'), undefined);
  assert.match(visibleText(byClass(menu, 'dcr-source-link')), /北京时间 · 18:11 更新/);
  assert.match(visibleText(byClass(face, 'dcr-forecast-time')), /明天 02:00/);
  assert.match(visibleText(byClass(face, 'dcr-summary-value')), /10月20日 14:33/);
  assert.match(visibleText(byClass(face, 'dcr-post-time')), /今天 14:55/);
  const times = descendants(face).filter(n => n.tag === 'time');
  assert.ok(times.length >= 3);
  for (const stamp of times) {
    assert.match(stamp.props.title, /北京时间/);
    const iso = new Date(stamp.props.dateTime).toISOString().slice(0, 19).replace('T', ' ');
    assert.ok(stamp.props.title.includes(iso + ' UTC'));
  }
  assert.equal(c.requests.length, 2);
});

test('the menu keeps date-only precision instead of inventing a time', () => {
  const { api } = client();
  const data = structuredClone(fixture.data);
  data.nextScheduled.schedulePrecision = 'date';
  const summary = api.ResetSummary({ data, t: key => api.zh[key], localeId: 'zh-CN', now });
  const forecast = byClass(summary, 'dcr-forecast-time');
  assert.match(visibleText(forecast), /明天/);
  assert.doesNotMatch(visibleText(forecast), /:|小时|分钟/);
  assert.equal(descendants(forecast).some(n => n.tag === 'time'), false);
});

test('history links directly to trusted records while a foreign URL is non-interactive', async () => {
  const c = client();
  const codex = structuredClone(fixture);
  codex.data.latestBanked.detailUrl = 'https://agyreset.com/zh/history/123?event=456';
  await loadFeeds(c, codex, snapshot());
  dockButton(c.renderDock()).props.onClick();
  const panel = activePanel(c.renderDock());
  const [first, second] = withClass(panel, 'dcr-summary-latest');
  assert.equal(first.tag, 'a');
  assert.equal(first.props.href, codex.data.latestGlobal.detailUrl);
  assert.equal(first.props.rel, 'noopener noreferrer');
  assert.equal(second.tag, 'span');
  assert.equal(second.props.href, undefined);
  assert.equal(second.props.onClick, undefined);
  assert.equal(visibleText(byClass(second, 'dcr-recent-kind')), '重置卡');
  assert.equal(byClass(panel, 'dcr-chevron'), undefined);
  assert.equal(byClass(panel, 'dcr-record-detail'), undefined);
  assert.equal(byClass(panel, 'dcr-post-disclosure'), undefined);
});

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
    'Antigravity 已经重置（全局重置 · Gemini）', 'Codex has reset (Global reset · Gemini)',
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

test('the status button switches in place without saving a permanent preference', async () => {
  const storage = new Map();
  const c = client({ storage });
  c.respond(url => jsonResponse(new URL(url).hostname === 'agyreset.com' ? antigravityStatus() : fixture));
  await Promise.all(Object.values(c.api.feeds).map(feed => feed.ensureStatus('zh-CN', false)));
  const button = id => descendants(c.renderDock()).find(n => n.props?.className === 'dcr-dock-button' && n.props['data-provider'] === id);
  assert.equal(button('codex'), undefined);
  assert.equal(button('antigravity').props['data-signal'], 'confirmed');
  button('antigravity').props.onClick();
  const tree = c.renderDock();
  assert.equal(button('antigravity').props['aria-expanded'], true);
  assert.equal(button('codex'), undefined);
  const dialog = descendants(tree).find(n => n.props?.role === 'dialog');
  assert.equal(dialog.props['data-provider'], 'antigravity');
  const control = byClass(dialog, 'dcr-provider-switch');
  assert.equal(control.props['data-target'], 'codex');
  assert.equal(byClass(dialog, 'dcr-scroller').props.id, control.props['aria-controls']);
  const panel = activePanel(dialog);
  const name = withClass(dialog, 'dcr-service-name').find(n => !n.props['aria-hidden']);
  assert.equal(visibleText(name), 'Antigravity');
  assert.equal(panel.props['aria-labelledby'], name.props.id);
  assert.match(visibleText(panel), /Varun Mohan/);
  assert.match(visibleText(panel), /Gemini/);
  assert.doesNotMatch(textOf(panel), /Tibo|Day 17|重置卡/);
  assert.equal(descendants(dialog).find(n => n.props?.className?.includes('dcr-source-link'))?.props.href, 'https://agyreset.com/zh/');
  const post = featuredPost(dialog);
  assert.equal(descendants(post).find(n => n.tag === 'a').props.href, 'https://x.com/_mohansolo/status/456');
  assert.doesNotMatch(textOf(post), /Tibo/);
  assert.ok(!storage.has('dsh-codex-reset-tracker.provider.v1'));
  control.props.onClick();
  assert.equal(button('codex').props['aria-expanded'], true);
  assert.equal(button('codex').props['data-signal'], 'forecast');
  assert.equal(button('antigravity'), undefined);
  assert.match(textOf(featuredPost(c.renderDock())), /Tibo/);
  assert.equal(c.requests.length, 2);
  button('codex').props.onClick();
  assert.equal(descendants(c.renderDock()).find(n => n.props?.role === 'dialog'), undefined);
});

test('blocked storage and a stale preference cannot override the default order', async () => {
  for (const shared of [{storageBlocked: true}, {storage: new Map([['dsh-codex-reset-tracker.provider.v1', 'codex']])}]) {
    const c = client(shared);
    await loadFeeds(c, snapshot(), snapshot());
    const first = dockButton(c.renderDock());
    assert.equal(first.props['data-provider'], 'antigravity');
    first.props.onClick();
    byClass(c.renderDock(), 'dcr-provider-switch').props.onClick();
    assert.equal(activePanel(c.renderDock()).props['data-provider'], 'codex');
  }
});

test('announcement timestamps never present as completion times and deadlines use the end of a window', () => {
  const { api } = client();
  const t = api.makeT(k => api.zh[k]);
  const { data } = antigravityStatus();
  const history = api.ResetHistory({data, t, localeId: 'zh-CN', now});
  const row = byClass(history, 'dcr-summary-latest');
  assert.match(visibleText(row), /全局重置 · Gemini.*今天 17:30/);
  assert.doesNotMatch(visibleText(row), /公告/);
  assert.match(byClass(row, 'dcr-summary-value').props.title, /公告.*北京时间/);
  assert.equal(descendants(row).find(n => n.tag === 'time').props.dateTime, data.latestGlobal.announcedAt);
  data.nextScheduled = { ...fixture.data.nextScheduled, scope: {plans:['plus']}, scheduleConstraint: 'deadline',
    scheduleWindow: {startAt:'2026-10-22T11:00:00Z', endAt:'2026-10-22T12:00:00Z'} };
  const summary = api.ResetSummary({data,t,localeId:'zh-CN',now});
  const heading = descendants(summary).find(n => n.tag === 'h3');
  assert.match(textOf(heading), /Gemini/);
  assert.doesNotMatch(textOf(heading), /17:30|Plus/);
  assert.match(visibleText(summary), /Plus.*最迟 20:00/);
  assert.match(summary.props['aria-label'], /Plus.*最迟.*今天 20:00/);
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
  dockButton(c.renderDock(), 'codex').props.onClick();
  const getRows = () => withClass(activePanel(c.renderDock()), 'dcr-recent-kind').map(visibleText);
  assert.deepEqual(getRows(), ['重置卡']);
  c.advance(20 * 60 * 1000);
  assert.deepEqual(getRows(), ['全局重置', '重置卡']);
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
  assert.deepEqual(reloaded.notifications.map(n=>n.title),['Antigravity 已经重置（全局重置 · Gemini）']);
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
  assert.match(api.dockSignal(status, t, now, 'zh-CN').detail, /第三方模型.*最迟 今天 23:00.*86%/);
});

test('a second forecast posted after a same-day completion survives until its own deadline', async () => {
  const c = client();
  const { api } = c;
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
  assert.match(signal.detail, /已重置.*Plus.*最迟 明天 08:00.*99%/);
  assert.match(textOf(api.ResetSummary({ data, t, localeId: 'zh-CN', now: at })), /今天已重置.*Plus.*99%/);
  c.advance(at - now);
  await loadFeeds(c, { ok: true, data }, snapshot());
  const button = dockButton(c.renderDock());
  assert.equal(hasCheck(button), true);
  assert.equal(visibleText(button), '99%');
  assert.match(button.props['aria-label'], /Codex.*已重置.*99%/);
  const unscored = structuredClone(data);
  unscored.nextScheduled.confidence = null;
  await loadFeeds(c, { ok: true, data: unscored }, snapshot());
  const pending = dockButton(c.renderDock());
  assert.equal(hasCheck(pending), true);
  assert.equal(dotOf(pending), 'scheduled');
  assert.equal(visibleText(pending), '');
  await loadFeeds(c, { ok: true, data }, snapshot());
  c.advance(12 * 3600000);
  const tomorrow = dockButton(c.renderDock());
  assert.equal(hasCheck(tomorrow), false);
  assert.equal(visibleText(tomorrow), '99%');
  c.advance(8 * 3600000 + 1000);
  assert.equal(dockButton(c.renderDock()).props['data-signal'], 'idle');
  assert.equal(api.reportedVerdict(data, Date.parse('2026-12-28T00:00:01Z')).scheduled, false);
  data.latestGlobal.relatedRecordIds = [];
  assert.equal(api.reportedVerdict(data, at).scheduled, true);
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
  await loadFeeds(c, fixture, antigravityStatus());
  const click = id => dockButton(c.renderDock(), id).props.onClick();
  const post = () => featuredPost(c.renderDock());
  click('antigravity');
  assert.match(visibleText(post()), /额度刷新。/);
  assert.equal(byClass(post(), 'dcr-post-toggle'), undefined);
  byClass(post(), 'dcr-post-language').props.onClick();
  assert.equal(c.api.feeds.antigravity.postLanguage.getSnapshot(), 'en');
  assert.equal(c.api.feeds.codex.postLanguage.getSnapshot(), null);
  assert.match(visibleText(post()), /Quota refresh/);
  byClass(c.renderDock(), 'dcr-provider-switch').props.onClick();
  assert.match(visibleText(post()), /猜你肯定以为我们忘了/);
  click('codex');
  assert.equal(byClass(c.renderDock(), 'dcr-card'), undefined);
  c.unmountDock();
  click('codex');
  byClass(c.renderDock(), 'dcr-provider-switch').props.onClick();
  assert.match(visibleText(post()), /Quota refresh/);
  assert.equal(c.requests.length, 2);
});

test('source clocks preserve explicit Pacific offsets, the day change and daylight-aware PT', () => {
  const { api } = client();
  const stamp = '2026-12-28T00:00:00.000Z';
  const title = api.timeDescription(stamp, 'zh-CN', 'PST');
  assert.match(title, /08:00:00 北京时间/);
  assert.match(title, /2026-12-28 00:00:00 UTC/);
  assert.match(title, /2026-12-27 16:00 PST/);
  assert.match(api.timeDescription(stamp, 'en', 'PDT'), /2026-12-27 17:00 PDT/);
  assert.match(api.timeDescription(stamp, 'en', 'PT'), /2026-12-27 16:00 PT/);
  assert.match(api.timeDescription('2026-06-28T00:00:00Z', 'en', 'PT'), /2026-06-27 17:00 PT/);
  assert.equal(api.zoneLabel(stamp, 'zh-CN', 'UTC'), 'UTC');
  assert.match(api.zoneLabel(stamp, 'zh-CN', 'America/Los_Angeles'), /UTC-8/);
  assert.doesNotMatch(api.timeDescription(stamp, 'zh-CN', 'unexpected'), /unexpected/);
});

test('explicit links to an older event preserve a separate already-announced forecast', () => {
  const { api } = client();
  const { data } = structuredClone(fixture);
  Object.assign(data.latestGlobal, { id: 'manual:111', completedAt: '2026-10-22T09:30:00Z', relatedRecordIds: ['111'] });
  Object.assign(data.nextScheduled, { id: '222', signalId: 'future222', announcedAt: '2026-10-22T06:55:00Z',
    effectiveAt: '2026-10-24T08:00:00Z', scheduleWindow: null, scheduleState: 'pending', confidence: 0.67 });
  const signal = api.dockSignal({ entry: { data } }, api.makeT(key => api.zh[key]), now, 'zh-CN');
  assert.equal(signal.confirmed, true);
  assert.equal(signal.chance, '67%');
  data.latestGlobal.relatedRecordIds.push('222');
  assert.equal(api.reportedVerdict(data, now).scheduled, false);
});
