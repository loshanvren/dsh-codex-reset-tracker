import Schema from '@deepseek-ai/schemastery';

export const Config = Schema.object({
  apiBaseUrl: Schema.string().default('https://didcodexreset.com/openapi/v1'),
  antigravityApiBaseUrl: Schema.string().default('https://agyreset.com/openapi/v1'),
  cacheTtlSeconds: Schema.number().default(60).min(5).max(3600),
  timeoutMs: Schema.number().default(20000).min(1000).max(120000),
});

const PROVIDERS = [
  { name: 'codex_reset', label: 'Codex', baseKey: 'apiBaseUrl' },
  { name: 'antigravity_reset', label: 'Antigravity', baseKey: 'antigravityApiBaseUrl' },
];
const KINDS = ['all', 'reset_scheduled', 'reset_completed'];
const LANGS = ['en', 'zh-CN', 'zh-HK', 'ja', 'ko'];
const CACHE_MAX = 32;

function rateLimitError(source, seconds) {
  const error = new Error(`${source} rate_limited. Retry in ${seconds}s.`);
  error.status = 429;
  error.retryAfter = seconds;
  return error;
}

function validResponseData(path, data) {
  const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  if (path === '/records') return Array.isArray(data?.items) && data.items.every(isRecord);
  return ['nextScheduled', 'latestGlobal', 'latestBanked'].every(field =>
    data?.[field] === null || isRecord(data?.[field]));
}

function makeApi(label, base, ttlSeconds) {
  // Keep both the request budget and cache local to this tool and profile.
  const responseCache = new Map();
  let retryAt = 0;

  return async function apiFetch(path, params, signal) {
    signal?.throwIfAborted();
    if (!URL.canParse(base)) throw new Error(`${label}: invalid API URL`);
    const url = new URL(base + path);
    const source = `${label} (${url.host}) ${path}`;
    for (const [key, value] of Object.entries(params || {})) {
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    }
    const key = url.toString();
    const hit = responseCache.get(key);
    const now = Date.now();
    if (hit && now - hit.at < ttlSeconds * 1000) return hit;
    if (now < retryAt) throw rateLimitError(source, Math.ceil((retryAt - now) / 1000));

    let res;
    try {
      res = await fetch(url, { signal, headers: { accept: 'application/json' } });
    } catch (cause) {
      if (signal?.aborted || cause.name === 'AbortError') throw cause;
      throw new Error(`${source} failed: ${cause.message}`, { cause });
    }
    const body = await res.json().catch(() => null);
    signal?.throwIfAborted();
    if (res.status === 429) {
      const at = Date.now();
      const header = res.headers.get('Retry-After');
      const delay = Number.isNaN(Number(header)) ? (Date.parse(header) - at) / 1000 : Number(header);
      const hints = [delay, Number(body?.retryAfter)].filter(Number.isFinite);
      const seconds = Math.ceil(Math.max(0, ...hints)) || 60;
      retryAt = Math.max(retryAt, at + seconds * 1000);
      throw rateLimitError(source, Math.ceil((retryAt - at) / 1000));
    }
    if (!res.ok || body?.ok !== true) {
      const error = new Error(
        `${source} failed: ${body?.error || (res.ok ? 'invalid response' : 'HTTP ' + res.status)}` +
          (body?.detail ? ` (${body.detail})` : ''),
      );
      error.status = res.status;
      throw error;
    }
    if (!validResponseData(path, body.data)) throw new Error(`${source} failed: invalid response data`);
    const entry = {
      at: Date.now(),
      data: body.data,
      meta: body.meta || null,
      rate: {
        limit: res.headers.get('X-RateLimit-Limit'),
        remaining: res.headers.get('X-RateLimit-Remaining'),
        reset: res.headers.get('X-RateLimit-Reset'),
      },
    };
    if (entry.rate.remaining === '0') {
      const reset = Date.parse(entry.rate.reset || '');
      retryAt = Math.max(retryAt, reset > entry.at ? reset : entry.at + 60000);
    }
    responseCache.set(key, entry);
    if (responseCache.size > CACHE_MAX) {
      const oldest = responseCache.keys().next().value;
      responseCache.delete(oldest);
    }
    return entry;
  };
}

function pickString(value, allowed) {
  return typeof value === 'string' && allowed.includes(value) ? value : undefined;
}

function pickPositiveInt(value, max) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 1) return undefined;
  return Math.min(Math.floor(value), max);
}

const RESET_TYPE_LEGEND =
  'resetType legend: global = global reset (全局重置). ' +
  'banked = banked reset (重置卡), a credit for later use. ' +
  'global_and_banked = one event covering both types (全局重置 + 重置卡). ' +
  'A record\'s kind (reset_scheduled / reset_completed) is separate from its resetType. ' +
  'Check scope for affected plans, quota windows and models. Public signals do not report personal quota.';

/**
 * Human-readable type explanation that keeps the raw value visible. Missing
 * or unknown values are reported as unknown, never guessed as global or joint.
 */
function describeResetType(value) {
  if (value === 'global') return 'type global (global reset)';
  if (value === 'banked') return 'type banked (banked reset)';
  if (value === 'global_and_banked') return 'type global_and_banked (one event covering both global and banked resets)';
  if (value === undefined || value === null || String(value).trim() === '') {
    return 'type unknown (not declared by the API)';
  }
  return `type ${value} (unknown reset type)`;
}

function describeTime(record) {
  if (record.kind === 'reset_scheduled') {
    const window = record.scheduleWindow;
    if (record.schedulePrecision === 'date') {
      if (window?.startAt && window.endAt) return `date window ${window.startAt} to ${window.endAt}`;
      return record.effectiveAt ? `date only (anchor ${record.effectiveAt})` : 'schedule date unknown';
    }
    if (record.scheduleConstraint === 'deadline' && (window?.endAt || record.effectiveAt)) {
      return `by ${window?.endAt || record.effectiveAt}`;
    }
    return window?.startAt || record.effectiveAt || window?.endAt || 'schedule time unknown';
  }
  return record.completedAt || record.effectiveAt || 'completion time unknown';
}

function describeScope(scope) {
  if (!scope) return 'scope unknown';
  const parts = [];
  if (Array.isArray(scope.plans) && scope.plans.length) parts.push('plans: ' + scope.plans.join(', '));
  if (Array.isArray(scope.windows) && scope.windows.length) parts.push('windows: ' + scope.windows.join(', '));
  if (scope.modelScope) {
    const ids = Array.isArray(scope.modelIds) && scope.modelIds.length ? ` (${scope.modelIds.join(', ')})` : '';
    parts.push(`models: ${scope.modelScope}${ids}`);
  }
  return parts.join(' · ') || 'scope unknown';
}

function describeRecord(prefix, record) {
  if (!record) return `${prefix}: none`;
  const bits = [`${prefix}: ${describeResetType(record.resetType)}`, describeTime(record)];
  if (record.kind === 'reset_scheduled' && record.scheduleState) bits.push(record.scheduleState);
  if (record.kind === 'reset_scheduled' && record.completedAt) bits.push(`completed ${record.completedAt}`);
  if (record.announcedAt) bits.push(`announced ${record.announcedAt}`);
  if (typeof record.confidence === 'number') {
    const forecast = record.kind === 'reset_scheduled' && record.scheduleState === 'pending';
    bits.push(`${forecast ? 'forecast' : 'signal'} confidence ${record.confidence}`);
  }
  const lines = [bits.join(' · '), describeScope(record.scope)];
  const handle = record.author?.handle || record.source?.handle;
  if (handle) lines.push(`author: @${handle}`);
  if (typeof record.text === 'string' && record.text) lines.push(`"${record.text.split('\n')[0].slice(0, 160)}"`);
  if (typeof record.translatedText === 'string' && record.translatedText && record.translatedText !== record.text) {
    lines.push(`translation: "${record.translatedText.split('\n')[0].slice(0, 160)}"`);
  }
  if (record.source?.url) lines.push(`source: ${record.source.url}`);
  if (record.detailUrl) lines.push(`detail: ${record.detailUrl}`);
  return lines.join('\n  ');
}

function renderResult(value, label, host) {
  const data = value.data || {};
  const records = value.action === 'records';
  const lines = [records
    ? `${label} reset records (${host}, kind=${value.query.kind}, page ${data.page ?? 1}, ${data.totalPages ?? 0} pages, ${data.total ?? 0} records)`
    : `${label} reset status (${host})`];
  if (value.meta?.generatedAt) lines.push(`snapshot generated at ${value.meta.generatedAt}`);
  if (data.currentTime) lines.push(`server query time: ${data.currentTime}`);
  if (data.timeZone) lines.push(`date-only schedule time zone: ${data.timeZone}. Timestamps ending in Z are UTC.`);
  lines.push('', RESET_TYPE_LEGEND, '');
  if (records) {
    if (!data.items.length) lines.push('(no records on this page)');
    for (const item of data.items) {
      const kind = item.kind === 'reset_scheduled' ? 'scheduled' : item.kind === 'reset_completed' ? 'completed' : 'unknown';
      lines.push(describeRecord(`[${kind}]`, item));
    }
  } else {
    lines.push(describeRecord('Next scheduled', data.nextScheduled));
    lines.push(describeRecord('Latest global reset', data.latestGlobal));
    lines.push(describeRecord('Latest banked reset', data.latestBanked));
  }
  if (value.rate?.remaining != null) {
    lines.push('', `API quota remaining at fetch: ${value.rate.remaining}/${value.rate.limit || 60} per hour`);
  }
  return lines.join('\n');
}

// Keep the literal ToolDefinition shape: profile-linked installs cannot resolve dsh-tools here.
function buildTool(config, provider = PROVIDERS[0]) {
  const { name, label, baseKey } = provider;
  const base = config[baseKey].replace(/\/+$/, '');
  const host = URL.canParse(base) ? new URL(base).host : 'invalid API URL';
  const apiFetch = makeApi(label, base, config.cacheTtlSeconds);

  return {
    name,
    description:
      `Query ${host} public signals about ${label} usage-limit resets. ` +
      'Use "status" for the next scheduled reset and latest confirmed global and banked resets. ' +
      'Use "records" for one page of history (kind: all | reset_scheduled | reset_completed, up to 10 per page). ' +
      'Every record carries resetType: global | banked | global_and_banked. Its kind (scheduled/completed) is a separate axis. ' +
      'Check scope for affected models and plans. No account-specific quota. ' +
      `Read-only, no key, cached for ${config.cacheTtlSeconds}s. The shared quota is 60 requests/hour.`,

    parameters: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['status', 'records'],
          description: '"status" for the live snapshot (default); "records" for paginated history.',
        },
        kind: {
          type: 'string',
          enum: KINDS,
          description: 'For "records", "all" omits fulfilled schedules. "reset_scheduled" includes historical schedules.',
        },
        page: { type: 'integer', minimum: 1, description: '1-based page number for action "records".' },
        pageSize: { type: 'integer', minimum: 1, maximum: 10, description: 'Records per page, 1-10. Defaults to 10.' },
        lang: {
          type: 'string',
          enum: LANGS,
          description: 'Optional translation language (adds translatedText to every record).',
        },
        timeZone: {
          type: 'string',
          description: 'Optional IANA time zone for interpreting date-only schedules in "status". Defaults to the site zone.',
        },
      },
      additionalProperties: false,
    },

    output: {
      schema: { type: 'object', additionalProperties: true },
      render(args, value) {
        return [{ type: 'text', text: renderResult(value, label, host) }];
      },
    },

    timeoutMs: config.timeoutMs,
    isConcurrencySafe() {
      return true;
    },

    async execute(args, exec) {
      const action = pickString(args && args.action, ['status', 'records']) || 'status';
      const lang = pickString(args && args.lang, LANGS);
      if (action === 'records') {
        const query = {
          kind: pickString(args && args.kind, KINDS) || 'all',
          page: pickPositiveInt(args && args.page, 100000) || 1,
          pageSize: pickPositiveInt(args && args.pageSize, 10) || 10,
        };
        if (lang) query.lang = lang;
        const entry = await apiFetch('/records', query, exec && exec.signal);
        return { action, query, data: entry.data, meta: entry.meta, rate: entry.rate };
      }
      const timeZone = typeof args?.timeZone === 'string' ? args.timeZone.trim() || undefined : undefined;
      const entry = await apiFetch('/status', { lang, timeZone }, exec && exec.signal);
      return { action, data: entry.data, meta: entry.meta, rate: entry.rate };
    },
  };
}

export function apply(ctx, config) {
  const resolved = Config(config || {});
  for (const provider of PROVIDERS) {
    ctx.effect(() => ctx.tools.register(buildTool(resolved, provider)), `codex-reset: ${provider.name} tool`);
  }
}

// Exported for regression tests only; unused at runtime.
export const buildToolForTests = buildTool;
export const describeResetTypeForTests = describeResetType;

export const inject = ['tools'];
