import assert from 'node:assert/strict';
import test from 'node:test';
import { apply, buildToolForTests, describeResetTypeForTests } from '../index.js';

// Synthetic API payloads (fixtures); values do not reflect live upstream data.
const statusBody = {
  ok: true,
  data: {
    currentTime: '2026-11-02T09:35:51.386Z',
    timeZone: 'America/Los_Angeles',
    nextScheduled: { id: 's-1', kind: 'reset_scheduled', resetType: 'global_and_banked', effectiveAt: '2026-11-02T18:00:00Z' },
    latestGlobal: { id: 'g-1', kind: 'reset_completed', resetType: 'global', announcedAt: '2026-10-28T06:29:38Z' },
    latestBanked: { id: 'b-1', kind: 'reset_completed', announcedAt: '2026-11-01T23:27:20Z' },
  },
  meta: { generatedAt: '2026-11-02T09:35:51Z' },
};
const recordsBody = {
  ok: true,
  data: {
    items: [
      { id: 'r-1', kind: 'reset_scheduled', resetType: 'banked', effectiveAt: '2026-11-03T18:00:00Z' },
      { id: 'r-2', kind: 'reset_completed', resetType: 'global_and_banked', announcedAt: '2026-10-30T06:00:00Z' },
      { id: 'r-3', kind: 'reset_completed', resetType: 'mystery', announcedAt: '2026-10-29T06:00:00Z' },
    ],
    page: 1,
    totalPages: 1,
    total: 3,
  },
  meta: { generatedAt: '2026-11-02T09:36:00Z' },
};

function stubFetch(body) {
  const original = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url: String(url), options });
    return {
      ok: true,
      json: async () => body,
      headers: { get: () => null },
    };
  };
  return { requests, restore() { globalThis.fetch = original; } };
}

test('describeResetType keeps known values and marks unknown values explicitly', () => {
  assert.equal(describeResetTypeForTests('global'), 'type global (global reset)');
  assert.equal(describeResetTypeForTests('banked'), 'type banked (banked reset)');
  assert.equal(
    describeResetTypeForTests('global_and_banked'),
    'type global_and_banked (one event covering both global and banked resets)',
  );
  assert.equal(describeResetTypeForTests(undefined), 'type unknown (not declared by the API)');
  assert.equal(describeResetTypeForTests(null), 'type unknown (not declared by the API)');
  assert.equal(describeResetTypeForTests(''), 'type unknown (not declared by the API)');
  assert.equal(describeResetTypeForTests('mystery'), 'type mystery (unknown reset type)');
});

test('status render explains reset types while preserving raw values and queries', async () => {
  const stub = stubFetch(statusBody);
  try {
    const tool = buildToolForTests({
      apiBaseUrl: 'https://example.test/openapi/v1',
      cacheTtlSeconds: 60,
      timeoutMs: 1000,
    });
    const value = await tool.execute({ action: 'status' });
    const rendered = tool.output.render({ action: 'status' }, value);
    const text = rendered.map((part) => part.text).join('\n');
    assert.match(text, /resetType legend: global = global reset \(全局重置\)/);
    assert.match(text, /banked = banked reset \(重置卡\), a credit for later use/);
    assert.match(text, /global_and_banked = one event covering both types \(全局重置 \+ 重置卡\)/);
    assert.match(text, /kind \(reset_scheduled \/ reset_completed\) is separate from its resetType/);
    assert.match(text, /Next scheduled: type global_and_banked \(one event covering both global and banked resets\)/);
    assert.match(text, /Latest global reset: type global \(global reset\)/);
    assert.match(text, /Latest banked reset: type unknown \(not declared by the API\)/);
    // Raw data stays available on the returned value for downstream callers.
    assert.equal(value.data.nextScheduled.resetType, 'global_and_banked');
    assert.equal(value.data.latestBanked.resetType, undefined);
    // Existing query parameters remain on the request.
    assert.equal(new URL(stub.requests[0].url).pathname, '/openapi/v1/status');
  } finally {
    stub.restore();
  }
});

test('records render explains each record type including unknown values', async () => {
  const stub = stubFetch(recordsBody);
  try {
    const tool = buildToolForTests({
      apiBaseUrl: 'https://example.test/openapi/v1',
      cacheTtlSeconds: 60,
      timeoutMs: 1000,
    });
    const value = await tool.execute({ action: 'records', kind: 'all', page: 1 });
    const text = tool.output.render({ action: 'records' }, value).map((part) => part.text).join('\n');
    assert.match(text, /resetType legend/);
    assert.match(text, /\[scheduled\]: type banked \(banked reset\)/);
    assert.match(text, /\[completed\]: type global_and_banked \(one event covering both global and banked resets\)/);
    assert.match(text, /type mystery \(unknown reset type\)/);
    assert.equal(value.query.kind, 'all');
  } finally {
    stub.restore();
  }
});

test('the tool description names the reset types and the kind axis', () => {
  const tool = buildToolForTests({
    apiBaseUrl: 'https://example.test/openapi/v1',
    cacheTtlSeconds: 60,
    timeoutMs: 1000,
  });
  assert.match(tool.description, /resetType: global \| banked \| global_and_banked/);
  assert.match(tool.description, /kind \(scheduled\/completed\) is a separate axis/);
});

function installTools(t, config = {}) {
  const tools = new Map();
  const cleanups = [];
  apply({
    tools: {
      register(tool) {
        assert.ok(!tools.has(tool.name));
        tools.set(tool.name, tool);
        return () => tools.delete(tool.name);
      },
    },
    effect(effect) { cleanups.push(effect()); },
  }, config);
  t.after(() => {
    for (const dispose of cleanups.reverse()) dispose();
    assert.equal(tools.size, 0);
  });
  assert.deepEqual([...tools.keys()].sort(), ['antigravity_reset', 'codex_reset']);
  return { codex: tools.get('codex_reset'), agy: tools.get('antigravity_reset') };
}

function render(tool, value) {
  return tool.output.render({}, value)[0].text;
}

test('both tools separate UTC announcement times and signal confidence from upcoming forecasts', (t) => {
  const { codex, agy } = installTools(t);
  const value = {
    action: 'status',
    data: {
      timeZone: 'Asia/Shanghai',
      latestGlobal: {
        kind: 'reset_completed', resetType: 'global', confidence: 0.91,
        announcedAt: '2026-12-24T22:51:24.000Z', completedAt: null, effectiveAt: null,
      },
      latestBanked: null,
      nextScheduled: {
        kind: 'reset_scheduled', resetType: 'banked', scheduleState: 'pending',
        confidence: 0.67, effectiveAt: null, announcedAt: '2026-12-25T10:00:00.000Z',
      },
    },
  };
  for (const tool of [codex, agy]) {
    const text = render(tool, value);
    assert.match(text, /全局重置.*重置卡/);
    assert.match(text, /date-only schedule time zone: Asia\/Shanghai.*UTC/);
    assert.match(text, /Latest global reset: .*completion time unknown.*announced 2026-12-24T22:51:24\.000Z.*signal confidence 0\.91/);
    assert.match(text, /Next scheduled: .*schedule time unknown.*forecast confidence 0\.67/);
    assert.doesNotMatch(text, /forecast confidence 0\.91/);
  }
});

test('registers and disposes both read-only tools with independent default endpoints', async (t) => {
  const { codex, agy } = installTools(t);
  const stub = stubFetch(statusBody);
  t.after(stub.restore);
  const abort = new AbortController();
  const snapshot = await codex.execute({});
  assert.deepEqual(Object.keys(snapshot).sort(), ['action', 'data', 'meta', 'rate']);
  assert.equal(snapshot.action, 'status');
  assert.equal(codex.timeoutMs, 20000);
  assert.match(render(codex, snapshot), /Codex reset status \(didcodexreset.com\)/);
  assert.match(agy.description, /Antigravity/);
  assert.match(agy.description, /agyreset\.com/);
  assert.equal(agy.timeoutMs, 20000);
  const status = await agy.execute({ lang: 'zh-CN', timeZone: 'Asia/Shanghai' }, { signal: abort.signal });
  const text = render(agy, status);
  assert.match(text, /Antigravity reset status \(agyreset.com\)/);
  assert.doesNotMatch(text, /Codex/i);
  assert.deepEqual(stub.requests.map(({ url }) => url), [
    'https://didcodexreset.com/openapi/v1/status',
    'https://agyreset.com/openapi/v1/status?lang=zh-CN&timeZone=Asia%2FShanghai',
  ]);
  assert.equal(stub.requests[1].options.signal, abort.signal);
  assert.deepEqual(stub.requests[1].options.headers, { accept: 'application/json' });
});

test('custom base URLs, caches and paginated translations stay local to their tool', async (t) => {
  const { codex, agy } = installTools(t, {
    apiBaseUrl: 'https://proxy.test/v1/',
    antigravityApiBaseUrl: 'https://proxy.test/v1/',
    timeoutMs: 3456,
  });
  const stub = stubFetch(recordsBody);
  t.after(stub.restore);
  const input = { action: 'records', kind: 'reset_scheduled', page: 2, pageSize: 10, lang: 'ja', timeZone: 'UTC' };
  const page = await agy.execute(input);
  assert.equal(agy.timeoutMs, 3456);
  assert.equal(codex.timeoutMs, 3456);
  assert.deepEqual(page.query, { kind: 'reset_scheduled', page: 2, pageSize: 10, lang: 'ja' });
  assert.deepEqual(page.data, recordsBody.data);
  assert.match(render(agy, page), /Antigravity reset records/);
  assert.match(render(agy, page), /proxy\.test/);
  assert.deepEqual(await agy.execute(input), page);
  await codex.execute(input);
  assert.equal(stub.requests.length, 2, 'same URL across providers must not reuse the other tool cache');
  assert.equal(stub.requests[0].url, 'https://proxy.test/v1/records?kind=reset_scheduled&page=2&pageSize=10&lang=ja');
  await agy.execute({ ...input, lang: 'ko' });
  assert.equal(stub.requests.length, 3);
});

test('model and plan limitations, announcement-only times and date windows are explicit', (t) => {
  const { agy } = installTools(t);
  const text = render(agy, {
    action: 'status',
    data: {
      latestGlobal: {
        kind: 'reset_completed', resetType: 'global', announcedAt: '2026-12-24T22:51:24Z',
        completedAt: null, effectiveAt: null, text: 'Gemini reset', translatedText: 'Gemini 重置',
        scope: { plans: ['unknown'], windows: ['unknown'], modelScope: 'gemini', modelIds: [] },
        author: { displayName: 'Example', handle: '_example' },
        source: { url: 'https://x.com/_example/status/1' },
      },
      latestBanked: null,
      nextScheduled: {
        kind: 'reset_scheduled', resetType: 'global', schedulePrecision: 'date', scheduleState: 'pending',
        scheduleWindow: { startAt: '2026-12-27T08:00:00Z', endAt: '2026-12-28T08:00:00Z' },
        scope: { plans: ['pro', 'ultra'], windows: ['weekly'], modelScope: 'named', modelIds: ['example-1'] },
      },
    },
  });
  assert.match(text, /completion time unknown.*announced 2026-12-24T22:51:24Z/);
  assert.match(text, /models: gemini/);
  assert.match(text, /plans: pro, ultra/);
  assert.match(text, /windows: weekly/);
  assert.match(text, /models: .*example-1/);
  assert.match(text, /date window.*2026-12-27T08:00:00Z.*2026-12-28T08:00:00Z/);
  assert.match(text, /Latest banked reset: none/);
  assert.match(text, /@_example/);
  assert.match(text, /Gemini 重置/);
  assert.match(text, /https:\/\/x\.com\/_example\/status\/1/);
  const deadline = render(agy, {
    action: 'status',
    data: { nextScheduled: { ...statusBody.data.nextScheduled, scheduleConstraint: 'deadline' } },
  });
  assert.match(deadline, /by 2026-11-02T18:00:00Z/);
});

test('429 enforces the longest retry hint across paths of only the affected provider', async (t) => {
  const { agy, codex } = installTools(t, { apiBaseUrl: 'https://codex.test/v2' });
  let now = 100000;
  t.mock.method(Date, 'now', () => now);
  const fetch = t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.host === 'agyreset.com' && now === 100000) {
      return Response.json({ ok: false, error: 'rate_limited', retryAfter: 8 }, {
        status: 429, headers: { 'Retry-After': '11' },
      });
    }
    return Response.json(statusBody, { headers: { 'X-RateLimit-Remaining': '42' } });
  });
  await assert.rejects(agy.execute({}), {
    status: 429, retryAfter: 11, message: /agyreset\.com.*rate_limited.*11s/,
  });
  now += 5000;
  await assert.rejects(agy.execute({ action: 'records' }), { status: 429, retryAfter: 6 });
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal((await codex.execute({})).rate.remaining, '42');
  assert.equal(fetch.mock.calls[1].arguments[0].host, 'codex.test');
  now += 6000;
  assert.equal((await agy.execute({})).rate.remaining, '42');
  assert.equal(fetch.mock.callCount(), 3);
});

test('non-JSON failures and body retry hints identify the right provider and are never cached', async (t) => {
  const { agy, codex } = installTools(t, { antigravityApiBaseUrl: 'https://agy.test/v2' });
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(statusBody));
  fetch.mock.mockImplementationOnce(async () => new Response('bad gateway', { status: 502 }));
  await assert.rejects(agy.execute({}), { status: 502, message: /Antigravity.*agy\.test.*502/ });
  assert.equal((await agy.execute({})).action, 'status');
  fetch.mock.mockImplementationOnce(async () => Response.json({
    ok: false, error: 'rate_limited', retryAfter: 22,
  }, { status: 429 }));
  await assert.rejects(codex.execute({}), { status: 429, retryAfter: 22, message: /didcodexreset\.com.*22s/ });
});

test('an empty snapshot is valid but malformed data and expired entries are not reused', async (t) => {
  const { agy } = installTools(t, { cacheTtlSeconds: 5 });
  const empty = { ok: true, data: { nextScheduled: null, latestBanked: null, latestGlobal: null } };
  let now = 100000;
  t.mock.method(Date, 'now', () => now);
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(empty));
  fetch.mock.mockImplementationOnce(async () => Response.json({ ok: true, data: {} }));
  await assert.rejects(agy.execute({}), /Antigravity.*invalid response data/);
  assert.match(render(agy, await agy.execute({})), /Next scheduled: none/);
  now += 4999;
  await agy.execute({});
  assert.equal(fetch.mock.callCount(), 2);
  now++;
  await agy.execute({});
  assert.equal(fetch.mock.callCount(), 3);
});

test('an invalid override or failing request leaves the other provider available and preserves cancellation', async (t) => {
  const { codex, agy } = installTools(t, { antigravityApiBaseUrl: 'invalid override' });
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(statusBody));
  await assert.rejects(agy.execute({}), /Antigravity.*invalid API URL/);
  fetch.mock.mockImplementationOnce(async () => { throw new Error('connection lost'); });
  await assert.rejects(codex.execute({}), /Codex.*didcodexreset\.com.*connection lost/);
  assert.equal((await codex.execute({})).action, 'status');
  await assert.rejects(codex.execute({}, { signal: AbortSignal.abort() }), { name: 'AbortError' });
  assert.equal(fetch.mock.callCount(), 2);
});

test('the last successful request permits cache hits and delays other queries for this service', async (t) => {
  const { agy, codex } = installTools(t);
  let now = Date.parse('2026-12-02T14:00:00Z');
  t.mock.method(Date, 'now', () => now);
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(statusBody, {
    headers: { 'X-RateLimit-Remaining': '0', 'X-RateLimit-Reset': '2026-12-02T14:02:00Z' },
  }));
  const status = await agy.execute({});
  assert.deepEqual(await agy.execute({}), status);
  await assert.rejects(agy.execute({ action: 'records' }), { status: 429, retryAfter: 120 });
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal((await codex.execute({})).action, 'status');
  now += 120000;
  assert.equal((await agy.execute({})).action, 'status');
  assert.equal(fetch.mock.callCount(), 3);
});

test('invalid status and history payloads are not cached and HTTP-date retry hints are honored', async (t) => {
  const { agy } = installTools(t);
  t.mock.method(Date, 'now', () => Date.parse('2026-12-02T14:00:00Z'));
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, {
    status: 429, headers: { 'Retry-After': 'Wed, 02 Dec 2026 14:01:40 GMT' },
  }));
  fetch.mock.mockImplementationOnce(async () => Response.json({ ok: true, data: { ...statusBody.data, latestGlobal: [] } }));
  await assert.rejects(agy.execute({}), /invalid response data/);
  fetch.mock.mockImplementationOnce(async () => Response.json({ ok: true, data: { items: [null] } }));
  await assert.rejects(agy.execute({ action: 'records' }), /invalid response data/);
  await assert.rejects(agy.execute({}), { status: 429, retryAfter: 100 });
});
