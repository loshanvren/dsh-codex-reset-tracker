window.__ModuleLoader__.load({
  id: 'dsh-codex-reset-tracker',
  factory(require) {
    const React = require('react');
    const { createPortal } = require('react-dom');
    const { useState, useEffect, useMemo, useCallback, useLayoutEffect, useRef } = React;
    const h = React.createElement;
    const useSyncExternalStore = React.useSyncExternalStore;

    const NS = 'codex-reset';
    const PROVIDERS = {
      codex: { id: 'codex', label: 'Codex', site: 'https://didcodexreset.com', apiBase: 'https://didcodexreset.com/openapi/v1' },
      antigravity: { id: 'antigravity', label: 'Antigravity', site: 'https://agyreset.com', apiBase: 'https://agyreset.com/openapi/v1' },
    };
    const POST_TRANSLATION_LANG = 'zh-CN';
    const TIBO_AVATAR_DATA_URI = 'data:image/webp;base64,UklGRoYIAABXRUJQVlA4IHoIAABQKwCdASqgAKAAPmEuk0ckIqGlJxLqQKAMCWVuSV+sDE9XxyhHBzt2BbIcoBHJkpQ1biZio+lZ+PKFPyn8VxnrY/Aiw31Dk1byo/W/sCkVtFNQzAgS/75/NhovpxPwPx4WAQLJiU26Fm3J+c/M0uscjO+OTFPEYTKCd87oOeBFp3wQquBLt8ka/n4xkxrtrGS0IquSEJSaMOn7XT7xenSU3JxlnrKxXkuF2d18TbuVLBrxx2Mvw09ByirKmMfqr7dUVIR1PQMjzTQIgwlvnWG3zbBUXRAberpkOQF6dTCwCAQ+3b+pbXuN2qH+h72Jnj4e/S+moLAj4ybZAfgZPsapwLHffd6FkzpzpcALZ1jNRJpos8/n9jMMOe3F4BBUvTT/NUvPHEty93KDRN8J+Z6NGq6OoBbZOVA7f22SeNOIVj3xupyHJyEmgOx231hrsqfY9syLtbkpjHwMJftQYxqcy/mQAP64cgnKi+EF/xb8c/BrwP7U/O3sHR/9lp9UDQpLGVsyP3/n8WX2of4fHw8pFZv3tPPiiIgD2kEeMasnB1uuI0nNJC7UIq1Hnk2f6lZf9c1EuhmiD9iYU8/oBvoeIuzwT6GPB3sBCkondujuDypq9Yl1/z3ISWSDnfjydFntHcrDA73y4E2JWlEiFKPLQceuc5OBz/Tp2jNwg275zdlYvZgeNASaKbt8RQNyWXyStcAvqjx/XMpxjRm6HOfHvMD5q5UT69iZBk5M6pt745ifNzvaIo1DncBEhCuHSavDSWyvxE5xPWE0FWFTeyal2raWuKfwALKGxembYAlIsO1U9I8DzLfmKLqFxhNrLparuE7mixieuw8xwgbl5YQqm4p7C4aV69mxQvPaxxsQ9xnjeLXSF2suMK9HX3LY92MR/uc3DGetqWFONSHAdXFdgZ35kK/Fzg8ZRkd9dh/1kkAPu+2o8PUUMVgGFVG7E4G6qYzvhek/N2Wllv3BVkbujsWhMGz60U1BtVN+N3HEO8roN3YfspIbxbluslgrZLgE6yIZMy/Yks3N238BcWLX7hsuajYWo8+xSHLcHBpMzXhWjbyRtMLvgY3k07DSxuZf9Jr86uu5yfev/SDTlKX5uGY99IwZvDVbgt9wFp6A7+HvLhqLqW4GYRu14G4xvKlk2ulFl2meZUwyrkep0Skeoxo6KE9+xkICbtNw/IpORyx4RJn88Cs97hoW5j4Ko0zpAS8vk0LVk+XqHncuZtSqdKaLErDvbpVfW7i24gw1A9XscBw6E8QfXhvRIv8aEauD1XkMS9Mtl5TgpZGWKVdo7x/K57rATNc4NrBA21Doe7ZKRaoDTGmKK6hXSZwEJ+k8P/ODpbVXIzmGXYZevUi8WpImCA7TT7yt4tNQmxUU6f/CNk5rmUyPonCyqffp/4yQpzVW6HH7pKPE0DedEwEpe2Rf0NCLlt1vZrjjL8VOHY6HHjCw150Klva/oPfW6Yi1+7Kt27IB5HvVJ0RAI95W6wfAbRrrlh6rGLqz7sVMcO6yJCOXozKImYLQIzLtQugd68Sunz/AeL8/ToKOVaksM9WkupH9ttUzMynn+cWIHb9QI2ZFT3DscV+D2oohneA3qqDot1lFH1uFW0suQM94JUKG2myxnBLP06n6jKhhsto8mRQeeiyo2w2/0TR+PopVA/NZ3K6tNFpGwPetaDj4Oa0anIvkz/TtPwf6VDkZ/I+TFBsrvCazkDhnwpnc1eZVgZGZJCTROQ4La89ue6NWC3vU4JX9s37wthxda/h7o65PipEfUTuZWvuzCrDJZRGaveYl1Tj6g8KuhvZHwl88Oo0EU+YfhXNL4nL50N6CVzg/+0S7aOwRBLQLjRUpUdFBUZsyvVHIvS7CKqDwYNQwDwsKj6q8NTPLpUqBYOntyP+asnZ/3aUCYl/oR+ojaxIc4gJ2c3rqDYEo25ThW6rU2TDIsLHoxz4W3Vf/BUqgg7GzfX1K4hiTJ2SMtRe/J9CqoXxqOgCuUH5c7uCOJZIfTquj7GuBG9IwZGhNYNcXcQnFXtX7ZSAie0YAwqDiqVY8ELTA8a5IJO+0AEE71OcLrQKLUm/J5KBAzZhTtPXBFijcD0DexG2soyx16vZj8D2DOEZ1wFbzE9jee1cURwXyejOge2cBkumhLvUcjEp2jSn+HZFnf/X9+rjs9t8wiz91RHTHzmnz/xp/t0rQ0z3cV+DLarGKCX7APSu+N2Sz1SfWMOSRvzfo2H3vfoUOWc382hoXX6OZwBf9aPp3gAtIBwIBvd3ygRWDS2MCLxTS6FPCgyL/HYZxrbYv5s0v45YO+a5+h1Xja7UmwrWD/CObR9ZnEeBxl8CrM3wsyMN8tCHdx0PuX4OsUsQxDjcRgezON6dl9/7svkq1My44LRZv+93vempev7PPqplIUyNk+XJnqRFA6wK9aeAKjnBObaC5u6Zxm3GJ2g+RJR34mJ+U0oohBz8Q+scR6W9ij8GZ4UHGnKm9WlQRFvngZrSgFP1Pk0NAJhocFmMopglm+0Jrk3toC6Bc7m9jLb6qpoJeesH+FxzIdwh1sxxSaMMBNSPnhPXtFKtvOHgQ4V2PzJeXKaSoY9q+zx2raAwfxbFF7pd1Vweqqimx0HKi/qe+hVfTTqP11nfw1OOfYSdOsobPxSfdJl1OnnVgJXJ/jmixr+HwgLTrI3fOyEzYMXsShe+5Hbm21stxZm3QH69nA7JuE4p0n4YnXZbw657XOhn+omP3AgLI/GyzxGItyYwDeZtLEZE61qp7Tc7EF3PNkdDkt1RODBfCCkzl/5IHqq+49aPCTuMv5Zyyh3hQ4s4Jwe/SdPAs9ufKIYdesCR+/EBrfIAAIjPPHg87jD1Q/KZqDlgjlDYTrAJHWMwxLGTHelypheltdd1WAAAA';
    const AUTO_REFRESH_MS = 10 * 60 * 1000;
    const INTERACTIVE_REFRESH_MS = 60 * 1000;
    const REQUEST_TIMEOUT_MS = 20 * 1000;
    const RELATED_SCHEDULE_TIMEOUT_MS = 5 * 1000;
    const CODEX_NOTICE_STORAGE_KEY = 'dsh-codex-reset-tracker.reset-notice.v1';
    const MAX_RESET_NOTICE_KEYS = 128;
    const zh = {
      'title': '重置雷达',
      'doneToday': '今天已重置',
      'notYet': '今天尚未重置',
      'yesterday': '昨天',
      'confidence': '数据源预测置信度',
      'refresh': '刷新 {provider} 重置状态',
      'statusOf': '{provider} 重置追踪状态',
      'switchProvider': '切换到 {provider}',
      'showOriginal': '查看原文',
      'showTranslation': '查看译文',
      'bankedToday': '今天已发放重置卡',
      'bankedNotice': '{provider} 已发放重置卡',
      'fullText': '全文',
      'loading': '正在获取重置状态…',
      'loadFailed': '加载失败',
      'confirmed': '已重置',
      'scheduled': '已排期',
      'noPlan': '暂无排期',
      'expand': '展开全文',
      'collapse': '收起',
      'refreshLimited': '{n} 后可刷新',
      'seconds': '{n} 秒',
      'limited': '请求过于频繁，请稍后重试。',
      'previousData': '当前显示上次获取的记录。',
      'noSchedule': '暂无排期',
      'scheduleUnknown': '排期时间未知',
      'errorTitle': '加载失败',
      'errorStale': '更新失败',
      'retry': '重试',
      'typeGlobal': '全局重置',
      'typeBanked': '重置卡',
      'typeGlobalBanked': '全局重置 + 重置卡',
      'typeUnknown': '类型未知',
      'noTime': '时间未知',
      'latestGlobalLabel': '最近全局重置',
      'latestBankedLabel': '最近重置卡',
      'noResetSummary': '暂无重置记录',
      'todayQuestion': '今天重置了吗？',
      'todayYes': '是',
      'todayNo': '否',
      'localTimeZone': '本地时区：{zone}',
      'fetchedAt': '获取于 {time}',
      'todayUnknown': '无法确认',
      'nextScheduleLabel': '预计下次重置',
      'scheduleToday': '（今天）',
      'scheduleTomorrow': '（明天）',
      'dataSource': '数据来源',
      'refreshFetched': '刷新 {provider} · 上次获取于 {time}',
      'openPost': '查看 {author} 的原帖',
      'posted': '公告',
      'byTime': '最迟',
      'allModels': '全部模型',
      'thirdParty': '第三方模型',
      'fiveHour': '5 小时额度',
      'weekly': '周额度',
      'notifyResetTyped': '{provider} 已经重置（{type}）',
      'compactGlobal': '全局',
      'compactBanked': '重置卡',
      'compactRecent': '最近重置',
      'compactForecast': '预计重置',
      'expectedShort': '预计',
      'compactUnknown': '状态待确认',
      'compactUpdated': '{time} 更新',
      'notifyAsk': '开启 {provider} 重置通知',
      'notifyOn': '关闭 {provider} 重置通知',
      'notifyBlocked': '系统通知已被阻止',
    };

    const en = {
      'title': 'Reset Radar',
      'doneToday': 'Reset today',
      'notYet': 'No reset today',
      'yesterday': 'Yesterday',
      'confidence': 'Source confidence',
      'refresh': 'Refresh {provider} reset status',
      'statusOf': '{provider} reset status',
      'switchProvider': 'Switch to {provider}',
      'showOriginal': 'Show original',
      'showTranslation': 'Show translation',
      'bankedToday': 'Banked reset issued today',
      'bankedNotice': '{provider} issued a banked reset',
      'fullText': 'Read more',
      'loading': 'Checking reset status…',
      'loadFailed': 'Error',
      'confirmed': 'Reset',
      'scheduled': 'Planned',
      'noPlan': 'No ETA',
      'expand': 'Read more',
      'collapse': 'Show less',
      'refreshLimited': 'Refresh in {n}',
      'seconds': '{n}s',
      'limited': 'Request limit reached. Try again shortly.',
      'previousData': 'Showing the last known status.',
      'noSchedule': 'No scheduled reset',
      'scheduleUnknown': 'Schedule time unknown',
      'errorTitle': 'Failed to load',
      'errorStale': 'Update failed',
      'retry': 'Retry',
      'typeGlobal': 'Global reset',
      'typeBanked': 'Banked reset',
      'typeGlobalBanked': 'Global + Banked reset',
      'typeUnknown': 'Unknown type',
      'noTime': 'time unknown',
      'latestGlobalLabel': 'Latest global reset',
      'latestBankedLabel': 'Latest banked reset',
      'noResetSummary': 'No reset record',
      'todayQuestion': 'Reset today?',
      'todayYes': 'Yes',
      'todayNo': 'No',
      'localTimeZone': 'Local time zone: {zone}',
      'fetchedAt': 'Fetched {time}',
      'todayUnknown': 'Unable to confirm',
      'nextScheduleLabel': 'Next expected reset',
      'scheduleToday': '(Today)',
      'scheduleTomorrow': '(Tomorrow)',
      'dataSource': 'Source',
      'refreshFetched': 'Refresh {provider} · Last fetched {time}',
      'openPost': 'Open original post by {author}',
      'posted': 'Posted',
      'byTime': 'By',
      'allModels': 'All models',
      'thirdParty': 'Third-party models',
      'fiveHour': '5-hour limit',
      'weekly': 'Weekly limit',
      'notifyResetTyped': '{provider} has reset ({type})',
      'compactGlobal': 'Global',
      'compactBanked': 'Banked',
      'compactRecent': 'Recent resets',
      'compactForecast': 'Expected reset',
      'expectedShort': 'Expected',
      'compactUnknown': 'Status unavailable',
      'compactUpdated': 'Updated {time}',
      'notifyAsk': 'Enable {provider} reset notifications',
      'notifyOn': 'Mute {provider} reset notifications',
      'notifyBlocked': 'Notifications blocked',
    };

    function makeT(raw) {
      return (key, params) => {
        let text;
        try {
          text = raw(key);
        } catch {
          text = undefined;
        }
        if (typeof text !== 'string') text = key;
        if (params) {
          text = text.replace(/\{(\w+)\}/g, (match, name) =>
            params[name] === undefined || params[name] === null ? match : String(params[name]),
          );
        }
        return text;
      };
    }

    function localeIdOf(service) {
      if (!service) return 'en';
      for (const getter of ['getSnapshot', 'getLocale']) {
        try {
          const snap = typeof service[getter] === 'function' ? service[getter]() : null;
          if (typeof snap === 'string') return snap;
          if (snap && typeof snap.active === 'string') return snap.active;
          if (snap && snap.active && typeof snap.active.id === 'string') return snap.active.id;
          if (snap && snap.active && typeof snap.active.locale === 'string') return snap.active.locale;
          if (snap && typeof snap.id === 'string') return snap.id;
          if (snap && typeof snap.locale === 'string') return snap.locale;
        } catch {}
      }
      return 'en';
    }

    const isZh = (id) => String(id || '').toLowerCase().startsWith('zh');
    const siteLangOf = (id) => (isZh(id) ? 'zh-CN' : 'en');
    const intlLocaleOf = (id) => (isZh(id) ? 'zh-CN' : 'en');

    function fmtAbs(iso, localeId) {
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return '-';
      try {
        return new Intl.DateTimeFormat(intlLocaleOf(localeId), {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(date);
      } catch {
        return date.toISOString().slice(0, 16).replace('T', ' ');
      }
    }

    function fmtAbsExact(iso, localeId) {
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return '';
      try {
        return new Intl.DateTimeFormat(intlLocaleOf(localeId), {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }).format(date);
      } catch {
        return date.toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, 'Z');
      }
    }

    function fmtAbsCompact(iso, localeId) {
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return '';
      try {
        const parts = new Intl.DateTimeFormat(intlLocaleOf(localeId), {
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
          numberingSystem: 'latn',
        }).formatToParts(date);
        const fields = Object.fromEntries(parts.map((part) => [part.type, part.value]));
        return fields.month + '/' + fields.day + ' ' + fields.hour + ':' + fields.minute;
      } catch {
        return String(date.getMonth() + 1).padStart(2, '0') + '/' +
          String(date.getDate()).padStart(2, '0') + ' ' +
          String(date.getHours()).padStart(2, '0') + ':' +
          String(date.getMinutes()).padStart(2, '0');
      }
    }

    // Prefer completedAt, then effectiveAt, and use announcedAt when needed.
    function resetCompletionTime(record) {
      if (!record) return null;
      let firstAvailable = null;
      for (const field of ['completedAt', 'effectiveAt', 'announcedAt']) {
        const value = record[field];
        if (typeof value !== 'string' || !value.trim()) continue;
        const candidate = { value: value.trim(), field };
        if (!firstAvailable) firstAvailable = candidate;
        if (Number.isFinite(Date.parse(candidate.value))) return candidate;
      }
      return firstAvailable;
    }

    function resolveSummaryTimeZone(apiTimeZone) {
      try {
        const localTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (localTimeZone) {
          new Intl.DateTimeFormat('en', { timeZone: localTimeZone });
          return localTimeZone;
        }
      } catch {
        // Use the API zone only when the browser has no usable local zone.
      }
      if (typeof apiTimeZone === 'string' && apiTimeZone.trim()) {
        try {
          new Intl.DateTimeFormat('en', { timeZone: apiTimeZone.trim() });
          return apiTimeZone.trim();
        } catch {
          // Intl's default zone remains the final fallback.
        }
      }
      return undefined;
    }

    function dateKeyAt(instant, timeZone) {
      const at = typeof instant === 'number' ? instant : Date.parse(instant || '');
      if (!Number.isFinite(at)) return null;
      try {
        const options = { year: 'numeric', month: '2-digit', day: '2-digit' };
        if (timeZone) options.timeZone = timeZone;
        const parts = new Intl.DateTimeFormat('en-CA', options).formatToParts(new Date(at));
        const fields = Object.fromEntries(parts.map((part) => [part.type, part.value]));
        if (!fields.year || !fields.month || !fields.day) return null;
        return fields.year + '-' + fields.month + '-' + fields.day;
      } catch {
        return null;
      }
    }

    // Reset types declared by the upstream OpenAPI. `kind` (scheduled/completed)
    // is a different axis and never substitutes for a type.
    const RESET_TYPE_VALUES = ['global', 'banked', 'global_and_banked'];

    /** Canonical type value, or null when the value is missing or unknown. */
    function resetTypeOf(record) {
      const value = record && record.resetType;
      return RESET_TYPE_VALUES.includes(value) ? value : null;
    }

    function resetTypeLabelKey(type) {
      if (type === 'global') return 'typeGlobal';
      if (type === 'banked') return 'typeBanked';
      if (type === 'global_and_banked') return 'typeGlobalBanked';
      return 'typeUnknown';
    }

    /** Which completion kinds a record's type covers; unknown types attribute nothing. */
    function resetTypeCoverage(type) {
      return {
        global: type === 'global' || type === 'global_and_banked',
        banked: type === 'banked' || type === 'global_and_banked',
      };
    }

    /** Label keys describing today's completed coverage, unknown listed explicitly. */
    function completedTypeLabelKeys(coverage) {
      if (!coverage) return ['typeUnknown'];
      const keys = [];
      if (coverage.global && coverage.banked) keys.push('typeGlobalBanked');
      else {
        if (coverage.global) keys.push('typeGlobal');
        if (coverage.banked) keys.push('typeBanked');
      }
      if (coverage.unknown) keys.push('typeUnknown');
      return keys;
    }

    /**
     * Per-type completion coverage for the browser-local day. Returns
     * {global, banked, unknown} booleans, or null when the day cannot be
     * determined or completion records exist that cannot be interpreted.
     * Unknown resetType completions count as "a reset happened" (unknown) but
     * never attribute to global or banked.
     */
    function todayCompletionCoverage(data, now) {
      if (!data) return null;
      const hasResetSummaryData = ['latestGlobal', 'latestBanked', 'nextScheduled']
        .some((field) => Object.prototype.hasOwnProperty.call(data, field));
      if (!hasResetSummaryData) return null;
      const timeZone = resolveSummaryTimeZone(data.timeZone);
      const currentAt = Number.isFinite(now)
        ? now
        : Date.parse(data.currentTime || '');
      const today = dateKeyAt(currentAt, timeZone);
      if (!today) return null;

      const coverage = { global: false, banked: false, unknown: false };
      const records = [data.latestGlobal, data.latestBanked].filter(Boolean);
      if (!records.length) return coverage;
      let sawCompletion = false;
      let unresolved = false;
      for (const record of records) {
        if (record.kind === 'reset_scheduled') continue;
        if (record.kind && record.kind !== 'reset_completed') {
          unresolved = true;
          continue;
        }
        const eventTime = resetCompletionTime(record);
        const eventDay = eventTime && dateKeyAt(eventTime.value, timeZone);
        if (!eventDay || Date.parse(eventTime.value) > currentAt) {
          unresolved = true;
          continue;
        }
        if (eventDay !== today) continue;
        sawCompletion = true;
        const type = resetTypeOf(record);
        const covers = resetTypeCoverage(type);
        if (covers.global) coverage.global = true;
        if (covers.banked) coverage.banked = true;
        if (!type) coverage.unknown = true;
      }
      if (!sawCompletion && unresolved) return null;
      return coverage;
    }

    function resetHappenedToday(data, now) {
      return hasCompletion(todayCompletionCoverage(data, now));
    }

    function hasCompletion(coverage) {
      if (coverage === null) return null;
      return coverage.global || coverage.banked || coverage.unknown;
    }

    function completionAnswerKey(coverage) {
      const completed = hasCompletion(coverage);
      if (completed === null) return 'todayUnknown';
      return completed ? 'todayYes' : 'todayNo';
    }

    // "Global" is an API type, not a promise that every model or plan
    // benefits. A Gemini-only completion must not hide a third-party forecast.
    function coversScope(done, pending) {
      const model = done?.modelScope;
      const target = pending?.modelScope;
      if (target && target !== 'unknown' && model !== 'all_models') {
        if (model !== target) return false;
        if (model === 'named' && Array.isArray(pending.modelIds) &&
            pending.modelIds.some(id => !Array.isArray(done.modelIds) || !done.modelIds.includes(id))) return false;
      }
      for (const field of ['plans', 'windows']) {
        const actual = done?.[field];
        const expected = pending?.[field];
        if (!Array.isArray(expected)) continue;
        if (!Array.isArray(actual) || !actual.length || actual.includes('unknown')) {
          if (expected.some(value => value !== 'unknown' && value !== 'all')) return false;
          continue;
        }
        if (actual.includes('all')) continue;
        if (expected.some(value => value !== 'unknown' && !actual.includes(value))) return false;
      }
      return true;
    }

    function scheduleExpiry(record) {
      const window = record?.scheduleWindow;
      return Date.parse(window?.endAt || window?.startAt || record?.effectiveAt || '');
    }

    function completionMatchesSchedule({ record, time }, next) {
      if (record.signalId && record.signalId === next.signalId) return true;
      if (next.completionRecordId) return record.id === next.completionRecordId;
      // Honor explicit links before the date/type fallback. A manual
      // completion linked to an older event cannot satisfy a second forecast.
      const links = relatedRecordIds(record);
      if (next.id && links.length) return links.includes(next.id);
      if (record.id && relatedRecordIds(next).includes(record.id)) return true;
      // Distinct signals can target the same plan on the same day. Only
      // explicit links above can associate two different known signals.
      if (record.signalId && next.signalId) return false;
      if (!coversScope(record.scope, next.scope)) return false;
      // A later announcement can schedule another reset of the same type.
      // Keep legacy same-day type matching if the source has no announcement time.
      const posted = Date.parse(next.announcedAt || '');
      return !Number.isFinite(posted) || posted <= Date.parse(time.value);
    }

    function forecastPercent(confidence) {
      // Decimal half steps such as 0.145 can fall just below 14.5 in binary.
      return Number.isFinite(confidence) && confidence >= 0 && confidence <= 1
        ? Math.round((confidence + Number.EPSILON) * 100) : null;
    }

    // Today's answer and the forecast describe two distinct questions.
    // Suppress a covered prediction only when every affected type is complete.
    function reportedVerdict(data, now) {
      const coverage = todayCompletionCoverage(data, now);
      const daily = {
        answerKey: completionAnswerKey(coverage),
        percent: null,
        scheduled: false,
        type: null,
        completed: coverage,
      };
      const next = data && data.nextScheduled;
      if (!next || next.kind !== 'reset_scheduled' ||
          (next.scheduleState && next.scheduleState !== 'pending')) return daily;
      // A schedule with an unknown type can never be counted as covered: an
      // unknown completion must not be assumed to be the same event. Its
      // forecast therefore stays visible and is labelled as unknown.
      const type = resetTypeOf(next);
      const needed = type === null ? null : resetTypeCoverage(type);
      // Unknown historical completion times do not invalidate a known future
      // schedule; only confirmed coverage may suppress its forecast.
      if (hasCompletion(coverage) && needed) {
        const events = todayCompletionEvents(data, now).filter(event => completionMatchesSchedule(event, next));
        const covered = ['global', 'banked'].every(kind => !needed[kind] ||
          events.some(event => resetTypeCoverage(event.type)[kind]));
        if (covered) return daily;
      }
      const targetAt = scheduleExpiry(next);
      const currentAt = Number.isFinite(now) ? now : Date.parse(data.currentTime || '');
      if (Number.isFinite(targetAt) && targetAt < currentAt) return daily;
      const percent = forecastPercent(next.confidence);
      return { ...daily, percent, scheduled: true, type: type || 'unknown' };
    }

    function recentResetEntries(data, now) {
      const seen = new Set();
      return [
        { record: data?.latestGlobal, labelKey: 'latestGlobalLabel' },
        { record: data?.latestBanked, labelKey: 'latestBankedLabel' },
      ].filter(({ record }) => {
        if (!record || (record.kind && record.kind !== 'reset_completed')) return false;
        if (Date.parse(resetCompletionTime(record)?.value || '') > now) return false;
        const id = record.signalId || record.id;
        if (id && seen.has(id)) return false;
        if (id) seen.add(id);
        return true;
      }).map((entry) => {
          const time = resetCompletionTime(entry.record)?.value;
          const timestamp = Date.parse(time || '');
          const hasTime = Number.isFinite(timestamp);
          return { ...entry, at: hasTime ? time : null, timestamp: hasTime ? timestamp : -Infinity };
        })
        .sort((left, right) => right.timestamp - left.timestamp);
    }

    // Both APIs return the original post alongside its translation. Changing
    // the interface language never needs a second network request.
    async function fetchResetData(provider, path, params, signal) {
      const url = new URL(provider.apiBase + path);
      url.searchParams.set('lang', POST_TRANSLATION_LANG);
      for (const [key, value] of Object.entries(params)) {
        if (value) url.searchParams.set(key, value);
      }
      const res = await fetch(url.toString(), {
        signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
        headers: { accept: 'application/json' },
      });
      // A proxy may return a non-JSON error. Honor Retry-After even then.
      const body = await res.json().catch(() => null);
      if (!res.ok || body?.ok !== true) {
        const error = new Error(body?.detail || body?.error || 'HTTP ' + res.status);
        error.status = res.status;
        if (res.status === 429) error.retryAfter = retryAfterSeconds(res, body);
        throw error;
      }
      const rate = {
        limit: toInt(res.headers.get('X-RateLimit-Limit')),
        remaining: toInt(res.headers.get('X-RateLimit-Remaining')),
        reset: res.headers.get('X-RateLimit-Reset'),
      };
      return { data: body.data, meta: body.meta || null, rate, at: Date.now() };
    }

    function retryAfterSeconds(res, body) {
      const header = res.headers.get('Retry-After');
      const seconds = header && Number.isNaN(Number(header))
        ? Math.ceil((Date.parse(header) - Date.now()) / 1000) : Number(header);
      const delay = Math.max(
        Number.isFinite(seconds) ? seconds : 0,
        Number.isFinite(Number(body?.retryAfter)) ? Number(body.retryAfter) : 0,
      );
      return Math.ceil(delay) || INTERACTIVE_REFRESH_MS / 1000;
    }

    function isStatusSnapshot(data) {
      return data && ['latestGlobal', 'latestBanked', 'nextScheduled'].every((key) =>
        data[key] === null || (typeof data[key] === 'object' && !Array.isArray(data[key])),
      );
    }

    function rateLimitUntil(rate) {
      if (rate.remaining !== 0) return 0;
      const reset = Date.parse(rate.reset || '');
      return reset > Date.now() ? reset : Date.now() + INTERACTIVE_REFRESH_MS;
    }

    function toInt(value) {
      if (value === null || value === undefined || String(value).trim() === '') return null;
      const n = Number(value);
      return Number.isFinite(n) ? n : null;
    }

    function createStore(initial) {
      let state = initial;
      const listeners = new Set();
      return {
        subscribe(cb) {
          listeners.add(cb);
          return () => listeners.delete(cb);
        },
        getSnapshot() {
          return state;
        },
        set(next) {
          state = next;
          for (const cb of listeners) cb();
        },
      };
    }

    /**
     * Unique completion events for the browser-local day, independent of which
     * status slot contains them. A joint event that occupies both slots yields
     * one event; two different types completing on the same day yield separate
     * events. Each event carries its reset type for the notification text.
     */
    function todayCompletionEvents(data, now) {
      if (resetHappenedToday(data, now) !== true) return [];
      const timeZone = resolveSummaryTimeZone(data.timeZone);
      const currentAt = Number.isFinite(now) ? now : Date.parse(data.currentTime || '');
      const today = dateKeyAt(currentAt, timeZone);
      const events = [];
      const seenKeys = new Set();
      for (const record of [data.latestGlobal, data.latestBanked]) {
        if (!record || (record.kind && record.kind !== 'reset_completed')) continue;
        const time = resetCompletionTime(record);
        const at = time && Date.parse(time.value);
        if (!Number.isFinite(at) || at > currentAt || dateKeyAt(at, timeZone) !== today) continue;
        // A signal may acquire a new source post without becoming a new reset.
        const legacyKey = record.id ? 'id:' + record.id : 'time:' + record.resetType + ':' + time.value;
        const key = record.signalId ? 'signal:' + record.signalId : legacyKey;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        events.push({ key, legacyKey, type: resetTypeOf(record) || 'unknown', time, record });
      }
      return events;
    }

    /** Kept for compatibility: the dedup identities behind today's events. */
    function todayCompletionKeys(data, now) {
      return todayCompletionEvents(data, now).map((event) => event.key);
    }

    /** Combined type label for freshly observed events, unknown kept explicit. */
    function resetNoticeTypeLabel(events, dictionary) {
      const types = new Set(events.map((event) => event.type));
      const segments = [];
      if (types.has('global_and_banked') || (types.has('global') && types.has('banked'))) {
        segments.push('typeGlobalBanked');
      } else {
        if (types.has('global')) segments.push('typeGlobal');
        if (types.has('banked')) segments.push('typeBanked');
      }
      if (types.has('unknown')) segments.push('typeUnknown');
      if (!segments.length) segments.push('typeUnknown');
      return segments.map((key) => dictionary[key]).join(' + ');
    }

    function normalizeResetNoticeKeys(keys) {
      return Array.from(new Set(keys.filter((key) =>
        typeof key === 'string' && key.length > 0 && key.length <= 1024,
      ))).slice(-MAX_RESET_NOTICE_KEYS);
    }

    /** undefined means this browser has not recorded its first baseline. */
    function readStoredResetNotices(storageKey) {
      try {
        const parsed = JSON.parse(window.localStorage.getItem(storageKey));
        return parsed && Array.isArray(parsed.keys) ? normalizeResetNoticeKeys(parsed.keys) : undefined;
      } catch {
        return undefined;
      }
    }

    function writeStoredResetNotices(storageKey, keys) {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify({ keys }));
      } catch {
        // Blocked storage still dedupes within this page through in-memory keys.
      }
    }

    function notificationPermission() {
      if (typeof Notification !== 'function') return 'unsupported';
      return Notification.permission || 'default';
    }

    // Permission is per origin. A separately stored choice prevents enabling
    // one service from subscribing the user to the other.
    function createNoticePreference(provider) {
      const key = 'dsh-codex-reset-tracker.notifications.' + provider.id;
      // Preserve Codex's pre-upgrade behavior when the origin already has permission.
      const initial = provider.id === 'codex' && notificationPermission() === 'granted';
      const read = () => {
        try {
          const value = window.localStorage.getItem(key);
          return value === null ? initial : value === 'on';
        } catch {
          return initial;
        }
      };
      const enabled = createStore(read());
      return {
        subscribe: enabled.subscribe,
        getSnapshot: enabled.getSnapshot,
        set(value) {
          enabled.set(value);
          try { window.localStorage.setItem(key, value ? 'on' : 'off'); } catch {}
        },
        onStorage(event) {
          if (event.key === key || event.key === null) enabled.set(read());
        },
      };
    }

    function showSystemResetNotice(provider, lang, events) {
      if (notificationPermission() !== 'granted' || !feeds[provider.id].notices.getSnapshot()) return;
      const dictionary = isZh(lang) ? zh : en;
      const scope = events.length === 1 && scopeDetails(events[0].record, key => dictionary[key]);
      const typeLabel = [resetNoticeTypeLabel(events, dictionary), scope].filter(Boolean).join(' · ');
      const bankedOnly = events.length && events.every(event => event.type === 'banked');
      const title = (bankedOnly ? dictionary.bankedNotice : dictionary.notifyResetTyped)
        .replace('{provider}', provider.label)
        .replace('{type}', typeLabel);
      try {
        const notice = new Notification(title, { tag: provider.id + '-reset-completed' });
        notice.onclick = () => {
          try {
            window.focus();
          } catch {
            // A background tab cannot always raise itself.
          }
          try {
            notice.close();
          } catch {
            // The browser already dismissed it.
          }
        };
      } catch {
        // Some browsers expose the API but refuse to construct a notification.
      }
    }

    /** A first observation is silent separately for each source. Keep Codex's
     * original key so upgrading does not replay previously observed resets. */
    function createCompletionObserver(provider) {
      const storageKey = provider.id === 'codex' ? CODEX_NOTICE_STORAGE_KEY
        : CODEX_NOTICE_STORAGE_KEY + '.' + provider.id;
      let knownKeys;
      return async function observeResetCompletion(data, lang, signal) {
        const current = todayCompletionEvents(data, Date.now());
        const update = () => {
          if (signal.aborted) return;
          const stored = readStoredResetNotices(storageKey);
          const seen = new Set([...(knownKeys || []), ...(stored || [])]);
          const baseline = knownKeys === undefined && stored === undefined;
          // Remember a post as a fallback when signalId disappears. Only
          // use that fallback on snapshots lacking a stable ID. A new signal
          // may legitimately reuse the same post as a previous completion.
          const fresh = current.filter(({ key, legacyKey }) =>
            !seen.has(key) && !seen.has(legacyKey) && (key !== legacyKey || !seen.has('post:' + legacyKey)));
          for (const { key, legacyKey } of current) {
            const fallback = 'post:' + legacyKey;
            if (key === legacyKey && seen.has(fallback)) continue;
            if (key !== legacyKey) {
              seen.delete(legacyKey);
              seen.add(fallback);
            }
            seen.add(key);
          }
          knownKeys = normalizeResetNoticeKeys([...seen]);
          writeStoredResetNotices(storageKey, knownKeys);
          if (!baseline && fresh.length) showSystemResetNotice(provider, lang, fresh);
        };
        const locks = typeof navigator !== 'undefined' && navigator.locks;
        if (locks && typeof locks.request === 'function') {
          try {
            await locks.request(storageKey, update);
            return;
          } catch {
            // Shared storage still helps if browser coordination is unavailable.
          }
        }
        update();
      };
    }

    function requestNotificationPermission(onPermission) {
      if (typeof Notification !== 'function' || typeof Notification.requestPermission !== 'function') return;
      let pending;
      try {
        pending = Notification.requestPermission();
      } catch {
        return;
      }
      Promise.resolve(pending).then((value) => onPermission(String(value || 'default')), () => {});
    }

    function NoticePermissionControl({ t, provider = PROVIDERS.codex, permission = notificationPermission(), onPermission }) {
      const choice = feeds[provider.id].notices;
      const enabled = useSyncExternalStore(choice.subscribe, choice.getSnapshot);
      if (permission === 'unsupported') return null;
      const blocked = permission === 'denied';
      const active = permission === 'granted' && enabled;
      const label = t(blocked ? 'notifyBlocked' : active ? 'notifyOn' : 'notifyAsk', { provider: provider.label });
      const toggle = () => {
        if (permission === 'granted') {
          choice.set(!active);
          return;
        }
        requestNotificationPermission((value) => {
          if (value === 'granted') {
            // Persist the current defaults on a first grant, and preserve
            // any explicit choices when the browser asks for permission again.
            for (const { notices } of Object.values(feeds)) {
              notices.set(notices === choice || notices.getSnapshot());
            }
          }
          onPermission?.(value);
        });
      };
      return h('button', {
        type: 'button', className: 'dcr-notify-toggle' + (active ? ' is-on' : ''),
        onClick: blocked ? undefined : toggle, disabled: blocked,
        title: label, 'aria-label': label, 'aria-pressed': active,
      }, h(IconBell, { size: 16, muted: !active }));
    }

    // Abort controllers are local to one request. Releasing the last dock
    // cancels outstanding work, including a secondary announcement lookup.
    function startRequest(timeoutMs) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      return {
        signal: controller.signal,
        finish() { clearTimeout(timer); },
        cancel() { clearTimeout(timer); controller.abort(); },
      };
    }

    // Compare public event fields only. Refresh timestamps, translated copy
    // and transient network failures must not reset a manual selection.
    function bulletinKey(data) {
      const event = row => row && [
        row.id, row.signalId, row.kind, row.resetType, row.announcedAt, row.completedAt, row.effectiveAt,
        row.scope?.plans, row.scope?.windows, row.scope?.modelScope, row.scope?.modelIds,
        relatedRecordIds(row), row.completionRecordId,
      ];
      const next = data.nextScheduled;
      return JSON.stringify([event(data.latestGlobal), event(data.latestBanked), event(next),
        next && [next.scheduleWindow?.startAt, next.scheduleWindow?.endAt,
          next.scheduleConstraint, next.schedulePrecision, next.scheduleState, forecastPercent(next.confidence)]]);
    }

    function createFeed(provider) {
      const statusStore = createStore({ phase: 'loading', entry: null, error: null, lang: null, retryAt: 0 });
      const relatedSchedulesStore = createStore([]);
      const notices = createNoticePreference(provider);
      const postLanguage = createStore(null);
      const observeResetCompletion = createCompletionObserver(provider);
      const consumers = new Set();
      let inflight = null;
      let relatedRequest = null;
      let relatedLookup = null;
      let pollTimer = null;
      let requestedLang;
      let lastAttempt = -Infinity;

      async function refreshRelatedSchedules(data) {
        if (relatedRequest || statusStore.getSnapshot().retryAt > Date.now()) return;
        const completions = completionsWithoutPost(data);
        if (!completions.length) return;
        const key = JSON.stringify(completions.map((record) => [record.id, relatedRecordIds(record)]));
        if (relatedLookup?.key === key && Date.now() < relatedLookup.expiresAt) return;
        const request = startRequest(RELATED_SCHEDULE_TIMEOUT_MS);
        relatedRequest = request;
        relatedLookup = { key, expiresAt: Date.now() + INTERACTIVE_REFRESH_MS };
        let limitedUntil = 0;
        try {
          // Fulfilled schedules may be omitted from kind=all.
          const page = await fetchResetData(provider, '/records', { kind: 'reset_scheduled' }, request.signal);
          if (!request.signal.aborted && Array.isArray(page.data?.items)) {
            relatedSchedulesStore.set(page.data.items);
            limitedUntil = rateLimitUntil(page.rate);
          }
        } catch (error) {
          // A supplemental failure never invalidates a working status or post.
          if (error.retryAfter) limitedUntil = Date.now() + error.retryAfter * 1000;
        } finally {
          request.finish();
          if (request === relatedRequest) {
            relatedRequest = null;
            const status = statusStore.getSnapshot();
            if (limitedUntil > status.retryAt) statusStore.set({ ...status, retryAt: limitedUntil });
            // A different manual completion can arrive while fetching this one.
            const latest = status.entry?.data;
            if (latest && latest !== data) void refreshRelatedSchedules(latest);
          }
        }
      }

      async function refreshStatus(request) {
        try {
          const params = { timeZone: resolveSummaryTimeZone() };
          const fresh = await fetchResetData(provider, '/status', params, request.signal);
          if (inflight !== request) return;
          if (request.signal.aborted || !isStatusSnapshot(fresh.data)) throw new Error('Invalid status');
          request.finish();
          const previous = statusStore.getSnapshot();
          const retryAt = Math.max(rateLimitUntil(fresh.rate), previous.retryAt);
          const key = bulletinKey(fresh.data);
          // The first reply establishes a baseline. It may arrive after the
          // user has already switched to the service that is still loading.
          const revision = previous.entry ? previous.entry.revision + Number(previous.entry.key !== key) : 0;
          statusStore.set({
            phase: 'ready', entry: { ...fresh, lang: requestedLang, key, revision },
            error: null, lang: requestedLang, retryAt,
          });
          void refreshRelatedSchedules(fresh.data);
          await observeResetCompletion(fresh.data, requestedLang, request.signal);
        } catch (err) {
          if (inflight !== request) return;
          const status = statusStore.getSnapshot();
          const retryAt = Math.max(status.retryAt, err.retryAfter ? Date.now() + err.retryAfter * 1000 : 0);
          let error = err;
          if (request.signal.aborted) {
            error = new Error(isZh(requestedLang) ? '请求超时，请重试。' : 'Request timed out. Please retry.');
          } else if (!err.status || err.status === 200) {
            error = new Error(isZh(requestedLang) ? '未能获取重置状态，请重试。' : 'Unable to fetch reset status. Please retry.');
          }
          statusStore.set({ ...status, phase: 'error', error, lang: requestedLang, retryAt });
        } finally {
          request.finish();
          if (inflight === request) inflight = null;
        }
      }

      function ensureStatus(lang, force) {
        requestedLang = lang;
        if (inflight) return inflight.promise;
        const status = statusStore.getSnapshot();
        const now = Date.now();
        if (status.retryAt > now) return Promise.resolve();
        if (!force && !status.retryAt && now - Math.max(status.entry?.at ?? -Infinity, lastAttempt) < INTERACTIVE_REFRESH_MS) {
          // If the dock was previously closed mid-lookup, reuse its fresh
          // status while resuming only the missing linked announcement.
          if (status.phase === 'ready' && status.entry && !relatedLookup) {
            void refreshRelatedSchedules(status.entry.data);
          }
          return Promise.resolve();
        }
        lastAttempt = now;
        // A retry is not a successful response; clear the error only on success.
        statusStore.set({ ...status, phase: status.entry ? 'refreshing' : 'loading', lang, retryAt: 0 });
        const request = startRequest(REQUEST_TIMEOUT_MS);
        inflight = request;
        request.promise = refreshStatus(request);
        return request.promise;
      }

      function refreshVisibleStatus() {
        if (consumers.size && document.visibilityState === 'visible') ensureStatus(requestedLang, false);
      }

      function refreshOnReconnect() {
        if (canPoll()) ensureStatus(requestedLang, statusStore.getSnapshot().phase === 'error');
      }

      function canPoll() {
        return consumers.size && (document.visibilityState === 'visible' ||
          (notificationPermission() === 'granted' && notices.getSnapshot()));
      }

      function pollStatus() {
        if (canPoll()) ensureStatus(requestedLang, false);
      }

      function retainStatusPolling(lang) {
        const consumer = { lang };
        consumers.add(consumer);
        requestedLang = lang;
        pollStatus();
        if (consumers.size === 1) {
          document.addEventListener('visibilitychange', refreshVisibleStatus);
          window.addEventListener('focus', refreshVisibleStatus);
          window.addEventListener('online', refreshOnReconnect);
          window.addEventListener('storage', notices.onStorage);
          pollTimer = setInterval(pollStatus, AUTO_REFRESH_MS);
        }
        return () => {
          if (!consumers.delete(consumer)) return;
          if (consumers.size) {
            requestedLang = [...consumers].at(-1).lang;
            return;
          }
          clearInterval(pollTimer);
          document.removeEventListener('visibilitychange', refreshVisibleStatus);
          window.removeEventListener('focus', refreshVisibleStatus);
          window.removeEventListener('online', refreshOnReconnect);
          window.removeEventListener('storage', notices.onStorage);
          // React may immediately remount a dock in the same task.
          Promise.resolve().then(() => {
            if (consumers.size) return;
            if (inflight) {
              inflight.cancel();
              inflight = null;
              lastAttempt = -Infinity;
              const status = statusStore.getSnapshot();
              statusStore.set({ ...status, phase: status.error ? 'error' : status.entry ? 'ready' : 'loading' });
            }
            if (relatedRequest) {
              relatedRequest.cancel();
              relatedRequest = null;
              relatedLookup = null;
            }
          });
        };
      }

      return { statusStore, relatedSchedulesStore, ensureStatus, retainStatusPolling, notices, postLanguage };
    }

    const feeds = {
      codex: createFeed(PROVIDERS.codex),
      antigravity: createFeed(PROVIDERS.antigravity),
    };

    const strokeProps = {
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.7,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
    };

    function ResetGlyph({ size }) {
      const s = size || 14;
      return h(
        'svg',
        { viewBox: '0 0 24 24', width: s, height: s, ...strokeProps },
        h('path', { d: 'M20 12a8 8 0 1 1-2.4-5.7' }),
        h('path', { d: 'M20 3.2v3.4h-3.4' }),
        h('circle', { cx: 12, cy: 12, r: 1.4, fill: 'currentColor', stroke: 'none' }),
      );
    }

    function IconRefresh({ size, className }) {
      const s = size || 13;
      return h(
        'svg',
        { viewBox: '0 0 24 24', width: s, height: s, className, ...strokeProps },
        h('path', { d: 'M20 12a8 8 0 1 1-2.4-5.7' }),
        h('path', { d: 'M20 3.2v3.4h-3.4' }),
      );
    }

    function IconTranslate() {
      return h('svg', { viewBox: '0 0 24 24', width: 17, height: 17, ...strokeProps, 'aria-hidden': true },
        h('path', { d: 'M2.75 6.5H15M9 3.2v3.3M6 9.5c1.4 3 3.5 5 5.6 6M13 6.5c-1.4 5-4.6 8.6-9.8 11' }),
        h('path', { d: 'M12 20.5 16.8 9.6l4.6 10.9M13.7 17h6.2' }));
    }

    function IconAlert({ size }) {
      const s = size || 13;
      return h(
        'svg',
        { viewBox: '0 0 24 24', width: s, height: s, ...strokeProps },
        h('circle', { cx: 12, cy: 12, r: 8.2 }),
        h('path', { d: 'M12 7.8v4.6' }),
        h('circle', { cx: 12, cy: 15.9, r: 0.9, fill: 'currentColor', stroke: 'none' }),
      );
    }

    function IconBell({ size, muted }) {
      return h('svg', { viewBox: '0 0 24 24', width: size || 16, height: size || 16, ...strokeProps },
        h('path', { d: muted ? 'M9 3a6 6 0 0 1 9 5c0 3 .6 4.7 1.2 5.8M6.3 6.3C6 7 6 7.6 6 8c0 7-3 7-3 9h14M10 21h4M3 3l18 18'
          : 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4' }));
    }

    function ScopeMark({ type, t, size = 16 }) {
      const glyph = (kind) => h('svg', { viewBox: '0 0 24 24', width: size, height: size, ...strokeProps, 'aria-hidden': true },
        ...(kind === 'global' ? [
          h('circle', { cx: 12, cy: 12, r: 8.5 }),
          h('ellipse', { cx: 12, cy: 12, rx: 3.7, ry: 8.5 }),
          h('path', { d: 'M3.5 12h17' }),
        ] : kind === 'banked' ? [
          h('rect', { x: 3.5, y: 5.5, width: 17, height: 13, rx: 2.5 }),
          h('path', { d: 'M3.5 9.5h17M8 14h3M16 12v4m-2-2h4' }),
        ] : [h('circle', { cx: 12, cy: 12, r: 8.5 }), h('path', { d: 'M9.5 9a2.5 2.5 0 1 1 4 2c-1.5 1-1.5 1.5-1.5 2M12 16h.01' })]));
      return h('span', {
        className: 'dcr-scope-mark is-' + type,
        'data-reset-type': type,
        role: 'img',
        title: t(resetTypeLabelKey(type)),
        'aria-label': t(resetTypeLabelKey(type)),
      }, ...(type === 'global_and_banked'
        ? [h('span', { className: 'is-global' }, glyph('global')), h('span', { className: 'is-banked' }, glyph('banked'))]
        : [glyph(type)]));
    }

    const CSS = `
/* Keep host text and hit targets in the same line box, including Claude Style. */
.dcr-dock,.dcr-card{
  --dcr-ink:#202023;--dcr-post-ink:#3d495d;--dcr-muted:#64646a;--dcr-rule:rgba(0,0,12,.11);
  --dcr-accent:#0565c8;--dcr-warn:#a75205;
  --dcr-track:rgba(0,0,12,.055);--dcr-hover:rgba(0,0,12,.055);--dcr-thumb:white;
  --dcr-surface:rgba(250,250,252,.94);--dcr-tip:#fafafc;--dcr-edge:rgba(0,0,15,.16);
  --dcr-shadow:0 12px 30px #13131a1b,0 2px 9px #19191d0f;
  --dcr-ease:cubic-bezier(.19,1,.22,1);
  font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",system-ui,sans-serif;
  font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;
}
body[data-ds-dark-theme] :is(.dcr-dock,.dcr-card){
  --dcr-ink:#f6f6f7;--dcr-post-ink:#ced8e7;--dcr-muted:#b7b7bf;--dcr-rule:rgba(255,255,255,.14);
  --dcr-accent:#79b6ff;--dcr-warn:#ffc276;
  --dcr-track:rgba(10,10,12,.42);--dcr-hover:rgba(255,255,255,.085);--dcr-thumb:#59595f;
  --dcr-surface:rgba(45,45,48,.95);--dcr-tip:#2d2d30;--dcr-edge:rgba(255,255,255,.19);
  --dcr-shadow:0 14px 38px #0005,0 3px 8px #0002;
}
.dcr-dock,.dcr-dock *,.dcr-card,.dcr-card *{box-sizing:border-box}
.dcr-card :is(button,a),.dcr-dock-button{
  display:inline-flex;align-items:center;justify-content:center;gap:5px;cursor:pointer;padding:0;
  border:0;background:transparent;border-radius:6px;text-decoration:none;color:inherit;font:inherit;
  -webkit-tap-highlight-color:transparent;transition:background-color .14s,color .14s,scale .18s var(--dcr-ease);
}
.dcr-dock svg,.dcr-card svg{display:block;flex:none}
.dcr-card :is(button:enabled,a):hover,.dcr-dock-button:is(:hover,[aria-expanded=true]){
  background-color:var(--dcr-hover);color:var(--dcr-ink)
}
.dcr-card :is(button:enabled,a):active,.dcr-dock-button:active{scale:.96}
.dcr-card :is(button,a,.dcr-content):focus-visible,.dcr-dock-button:focus-visible{
  outline:2px solid var(--dcr-accent);outline-offset:-2px
}
.dcr-card button:is(:disabled,[aria-disabled=true]){opacity:.52;cursor:default}
.dcr-dock{
  display:inline-flex;align-items:center;align-self:center;gap:0;flex:0 0 auto;min-width:max-content;
  color:var(--dsw-alias-label-secondary,var(--dcr-muted));font-size:12px;line-height:1;
}
.dcr-dock-button{position:relative;font-variant-numeric:tabular-nums;flex:none;min-height:24px;min-width:26px;padding:0 6px;gap:0;font-weight:500;max-width:100%}
.dcr-dock-button[aria-expanded=true]{color:var(--dcr-ink)}
.dcr-brand{position:relative;display:grid;place-items:center;width:16px;height:16px;flex:none}
.dcr-brand>svg:not(.dcr-check),.dcr-brand-color{position:absolute;inset:0;width:100%;height:100%;transition:opacity .17s}
.dcr-card .dcr-brand>svg,.dcr-dock-button[aria-expanded=true] .dcr-brand>svg:not(.dcr-check){opacity:0}
.dcr-dock-button .dcr-brand{width:15px;height:15px;animation:dcr-glyph-in .23s var(--dcr-ease)}
.dcr-dock-button .dcr-brand-color{opacity:0}
.dcr-dock-button[aria-expanded=true] .dcr-brand-color{opacity:1}
.dcr-score{display:block;flex:none;overflow:hidden}
.dcr-chip-probability{
  display:block;width:max-content;font-size:11.5px;padding-left:4px;letter-spacing:-.028em;white-space:nowrap;
  animation:dcr-score-in .23s ease-out
}
.dcr-brand .dcr-check{
  width:11px;height:11px;position:absolute;bottom:-3px;right:-4px;color:#188650;
  border-radius:50%;box-shadow:0 0 0 1px var(--dsw-alias-bg-layer-1,var(--dcr-tip))
}
.dcr-brand-color{mask-size:100% 100%;background:linear-gradient(160deg,#9084fa,#305aff)}
.dcr-brand[data-brand=antigravity] .dcr-brand-color{background:conic-gradient(from 230deg at 52% 61%,#357bff 0%,#40b66a 24%,#fbbc04 35%,#eb4335 47%,#4285ff 64%,#357bff)}
.dcr-brand[data-dot]::after{
  content:"";width:5px;height:5px;position:absolute;top:-1px;right:-2px;border-radius:50%;
  background:var(--dcr-accent);box-shadow:0 0 0 1px var(--dsw-alias-bg-layer-1,var(--dcr-tip))
}

.dcr-brand[data-dot=error]::after{background:var(--dcr-warn)}
[data-dsh-claude-send-ghost] .dcr-dock{visibility:hidden}
.dcr-status-button{opacity:var(--dsh-claude-footer-ink-opacity,.86);color:var(--dcr-ink)}
.dcr-status-button:is(:hover,[aria-expanded=true],:focus-visible){opacity:1}
@keyframes dcr-glyph-in{from{transform:scale(.76);opacity:.4}to{transform:none;opacity:1}}
@keyframes dcr-score-in{0%,42%{opacity:0}to{opacity:1}}

/* The pointer stays aligned with the originating button when clamped at either edge. */
.dcr-card{
  position:fixed;z-index:2147483000;display:flex;flex-direction:column;width:min(324px,100vw - 16px);
  max-height:calc(100dvh - 16px);padding:0;border:0;border-radius:17px;
  font-size:13px;line-height:1.42;letter-spacing:normal;color:var(--dcr-ink);text-align:start;
  background:var(--dcr-tip);
  box-shadow:var(--dcr-shadow),0 0 0 .5px var(--dcr-edge);
  transform-origin:var(--anchor) calc(100% + 12px);--dcr-dy:8px;
  --dcr-slide:.355s cubic-bezier(.23,.82,.24,1);
  transition:opacity .145s ease-out,transform .33s cubic-bezier(.19,1.06,.31,1);
}
/* Prefixed-only WebKit can expose legible host text through a fixed portal. */
@supports (backdrop-filter:blur(1px)){
  .dcr-card{background:var(--dcr-surface);backdrop-filter:saturate(170%) blur(35px)}
}
.dcr-card[data-side=below]{transform-origin:var(--anchor) -12px;--dcr-dy:-8px}
.dcr-card[data-side=compact]{transform-origin:50% 50%;--dcr-dy:0px}
.dcr-card:not([data-side]),.dcr-card[aria-hidden=true]{
  opacity:0;pointer-events:none;transform:translateY(var(--dcr-dy)) scale(.88);
  transition:opacity .135s ease-in,transform .15s cubic-bezier(.45,0,.68,.64);
}
.dcr-card:not([data-side]){visibility:hidden}
.dcr-card[aria-hidden=true]{transform:translateY(var(--dcr-dy)) scale(.93)}
.dcr-card>:is(.dcr-head,.dcr-scroller,.dcr-foot){
  transition:opacity .16s ease-out .035s,transform .31s var(--dcr-ease) .025s
}
.dcr-card:not([data-side])>:is(.dcr-head,.dcr-scroller,.dcr-foot){
  opacity:0;transform:translateY(var(--dcr-dy))
}
.dcr-card:is([data-side=above],[data-side=below])::after{
  content:"";width:12px;height:12px;background:var(--dcr-tip);position:absolute;
  left:calc(var(--anchor) - 6px);bottom:-5.5px;transform:rotate(45deg);border-radius:0 1px 3px 1px;
  clip-path:polygon(108% -5%,110% 110%,-5% 108%);box-shadow:.6px .6px 0 var(--dcr-edge);pointer-events:none;
  transition:left var(--dcr-slide)
}
.dcr-card[data-side=below]::after{bottom:auto;top:-5.5px;transform:rotate(225deg)}
.dcr-head{
  flex:none;display:flex;align-items:center;gap:8px;height:42px;padding:0 16px;margin:7px 0 0;
  line-height:1.25;user-select:none;-webkit-user-select:none;
}
.dcr-head .dcr-brand{width:22px;height:22px}
.dcr-names{display:grid;font-size:15px;font-weight:600;letter-spacing:-.018em}
.dcr-service-name{grid-area:1/1}
.dcr-service-name[aria-hidden=true]{opacity:0}
.dcr-card button.dcr-provider-switch{
  position:relative;cursor:pointer;flex:none;display:grid;place-items:center;isolation:isolate;
  margin:0 -3px 0 auto;padding:0;width:36px;height:36px;border-radius:50%;corner-shape:round;
  color:var(--dcr-muted);touch-action:manipulation
}
.dcr-card button.dcr-provider-switch:is(:enabled:hover,:active){background-color:transparent;scale:1}
.dcr-card button.dcr-provider-switch:focus-visible{outline:none}
.dcr-card:not([data-pointer=true]) .dcr-provider-switch:focus .dcr-switch-face{outline:1.5px solid var(--dcr-accent);outline-offset:1.5px}
/* Only the caption grows left. The pointer and the flight destination stay put. */
.dcr-switch-face{
  position:absolute;right:3px;top:3px;display:grid;grid-template-columns:0fr 30px;
  align-items:center;width:max-content;height:30px;border-radius:15px;corner-shape:round;
  background:color-mix(in srgb,var(--dcr-ink) 4.5%,transparent);
  box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dcr-ink) 6%,transparent);
  transition:grid-template-columns .24s var(--dcr-ease),background-color .2s
}
.dcr-card .dcr-switch-face .dcr-brand{justify-self:center;width:17px;height:17px}
.dcr-switch-label{
  min-width:0;overflow:hidden;white-space:nowrap;opacity:0;transition:opacity .09s;
  color:var(--dcr-ink);font-size:12px;font-weight:500;letter-spacing:-.01em;line-height:18px
}
.dcr-switch-label>span{display:block;width:max-content;padding:0 1px 0 11px}
.dcr-provider-switch .dcr-brand-color{transition:scale .25s var(--dcr-ease)}
.dcr-provider-switch:active .dcr-brand-color{scale:.89;transition-duration:.08s}
@media (min-width:287px){
  .dcr-card:not([data-pointer=true]) .dcr-provider-switch:focus .dcr-switch-face,
  .dcr-provider-switch[data-peek=true] .dcr-switch-face{
    grid-template-columns:1fr 30px;
    background-color:color-mix(in srgb,var(--dcr-ink) 7%,transparent);
    transition:grid-template-columns .36s var(--dcr-ease) .09s,background-color .18s
  }
  .dcr-card:not([data-pointer=true]) .dcr-provider-switch:focus .dcr-switch-label,
  .dcr-provider-switch[data-peek=true] .dcr-switch-label{
    opacity:1;transition:opacity .16s ease-out .17s
  }
}
/* Press the glyph, never shrink the hit area under the pointer. */
.dcr-provider-switch:active .dcr-switch-face{
  background-color:color-mix(in srgb,var(--dcr-ink) 12%,transparent)
}
.dcr-transit{
  visibility:hidden;position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;
  z-index:4;contain:layout paint;user-select:none
}
.dcr-wave{
  position:absolute;border-radius:50%;corner-shape:round;transform-origin:center;
  border:1px solid color-mix(in srgb,var(--dcr-accent) 15%,transparent);
  box-shadow:0 0 9px 8px var(--dcr-tip),inset 0 0 9px 8px var(--dcr-tip),
    0 0 22px 4px color-mix(in srgb,var(--dcr-ink) 13%,transparent),
    inset 0 0 26px color-mix(in srgb,var(--dcr-accent) 11%,transparent)
}
.dcr-transit .dcr-brand{position:absolute;left:0;top:0;width:24px;height:24px}

/* Both faces share a baseline. The post and history wrap at their natural width. */
.dcr-scroller{min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;overflow-x:hidden;overflow-anchor:none}
.dcr-stack{display:grid;position:relative;isolation:isolate;overflow:clip;grid-template-columns:minmax(0,1fr)}
.dcr-content{grid-area:1/1;min-width:0;display:flex;flex-direction:column;padding:0 17px}
.dcr-content[aria-hidden=true]{visibility:hidden;pointer-events:none}
.dcr-status-line{padding:9px 0 15px;overflow-wrap:anywhere}
.dcr-card .dcr-reset-heading{
  font:inherit;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif!important;
  font-size:20px;line-height:1.37;font-weight:610;letter-spacing:-.036em;color:inherit;margin:0
}
.dcr-reset-completion{display:block;margin-top:4px;font-size:13px;font-weight:500;color:var(--dcr-muted);letter-spacing:normal}
.dcr-completion-time{margin-left:6px}
.dcr-outlook{display:flex;align-items:center;gap:6px;min-height:20px;margin-top:4px;font-size:13px;line-height:1.45;color:var(--dcr-muted)}
.dcr-outlook>*{min-width:0}
.dcr-outlook .dcr-forecast-time::before{content:"·";margin-right:6px}
.dcr-forecast-probability{margin-left:auto;color:var(--dcr-accent);font-size:14px;font-weight:600;white-space:nowrap}

.dcr-source-post{border-top:.5px solid var(--dcr-rule);padding:10px 0 12px}
.dcr-byline{display:flex;align-items:center;gap:7px}
.dcr-card a.dcr-post-author{
  min-width:0;min-height:26px;margin:0 -4px;padding:0 4px;gap:7px;
  justify-content:flex-start;color:var(--dcr-ink)!important
}
.dcr-card a.dcr-post-author:hover .dcr-author-name{color:var(--dcr-accent)}
.dcr-avatar-wrap{
  position:relative;display:grid;place-items:center;background:var(--dcr-track);overflow:hidden;
  border-radius:50%;corner-shape:round;width:20px;height:20px;flex:none
}
.dcr-avatar-wrap::before{content:attr(data-initial);font-size:11px;font-weight:580}
.dcr-card .dcr-post-avatar{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%;corner-shape:round}
.dcr-post-avatar[hidden]{display:none}
.dcr-author-name{font-size:13px;font-weight:570;text-overflow:ellipsis;overflow:hidden;white-space:nowrap;letter-spacing:-.015em}
.dcr-post-time{font-size:11.5px;white-space:nowrap;color:var(--dcr-muted)}
.dcr-card button.dcr-post-language{color:var(--dcr-muted);height:26px;width:26px;flex:none;margin:0 -4px 0 auto}
.dcr-post-body{position:relative;overflow:hidden;margin-top:5px;transition:height .29s var(--dcr-ease)}
.dcr-post-body:not([style]){max-height:65px}
.dcr-card p.dcr-post-text{
  overflow-wrap:anywhere;white-space:normal;user-select:text;-webkit-user-select:text;
  font:400 13.75px/1.56 -apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif!important;
  color:var(--dcr-post-ink)!important;letter-spacing:.002em;margin:0;padding:0;animation:dcr-post-in .21s var(--dcr-ease)
}
@keyframes dcr-post-in{from{opacity:.2;transform:translateY(4px)}to{opacity:1;transform:none}}
.dcr-card .dcr-post-body[data-expanded=false] p.dcr-post-text{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
.dcr-card .dcr-post-body[data-expanded=true] p.dcr-post-text{white-space:pre-wrap}
.dcr-card button.dcr-post-toggle{
  min-height:24px;display:flex;margin:0 -4px -3px;padding:0 4px;font-size:12px;color:var(--dcr-accent);
}
.dcr-card button.dcr-post-toggle:hover{background:transparent;color:var(--dcr-accent);text-decoration:underline}
.dcr-recent{border-top:.5px solid var(--dcr-rule);padding:5px 0;margin-top:auto}
.dcr-card .dcr-summary-latest{
  display:flex;align-items:center;justify-content:flex-start;gap:7px;width:calc(100% + 10px);margin:0 -5px;
  padding:3px 5px;min-height:27px;text-align:start;overflow-wrap:anywhere;color:var(--dcr-muted)!important;font-size:12px
}
.dcr-scope-mark{display:inline-flex;flex:none;color:var(--dcr-muted)}
.dcr-recent-kind{color:var(--dcr-ink)}
.dcr-summary-value{margin-left:auto;font-size:11.5px;color:var(--dcr-muted);text-align:end;white-space:nowrap}
.dcr-foot{flex:none;margin:0 17px;min-height:36px;display:flex;align-items:center;border-top:.5px solid var(--dcr-rule);color:var(--dcr-muted)}
.dcr-card a.dcr-source-link{justify-content:flex-start;min-height:28px;padding:0 4px;margin-left:-4px;min-width:0;font-size:11.5px;overflow-wrap:anywhere;color:var(--dcr-muted)!important}
.dcr-foot-tools{display:flex;gap:3px;margin-inline-start:auto;margin-right:-4px}
.dcr-foot-tools button{width:26px;height:26px}
.dcr-foot-tools .is-on{color:var(--dcr-accent)}
.dcr-refresh-action[aria-busy=true] svg{animation:dcr-spin .75s linear infinite}
@keyframes dcr-spin{to{transform:rotate(360deg)}}
.dcr-loading,.dcr-empty{display:flex;align-items:center;justify-content:center;gap:6px;min-height:98px;color:var(--dcr-muted)}
.dcr-error{display:flex;align-items:center;gap:9px;margin:12px 0;min-height:44px;overflow-wrap:anywhere}
.dcr-error:only-child{margin:auto 0;min-height:110px}
.dcr-error-main{min-width:0;flex:1}
.dcr-error-icon{color:var(--dcr-warn)}
.dcr-error-title{font-weight:550}
.dcr-error-text{font-size:12px;color:var(--dcr-muted)}
.dcr-card button.dcr-btn{font-size:12px;color:var(--dcr-accent);min-height:28px;padding-inline:7px}
@media(max-width:480px){
  .dcr-dock-button{padding-inline:4px}
  .dcr-chip-probability{font-size:11px;padding-left:3px}
}
@media(max-width:340px){
  .dcr-card .dcr-reset-heading{font-size:18px}
  .dcr-content{padding-inline:14px}
  .dcr-foot{margin-inline:14px}
  .dcr-card .dcr-summary-latest{gap:6px}
}
@media(max-width:280px){
  .dcr-summary-latest time,.dcr-post-time{white-space:normal}
  .dcr-names{font-size:13px}
}
@media(pointer:coarse){
  .dcr-dock-button{min-height:34px;min-width:34px}
  .dcr-card :is(a.dcr-summary-latest,a.dcr-source-link,button.dcr-post-language,a.dcr-post-author){min-height:38px}
  .dcr-card button.dcr-post-toggle{min-width:42px}
  .dcr-card button.dcr-post-language,.dcr-foot-tools button{width:38px;height:38px}
}
@media(prefers-reduced-motion:reduce){
  .dcr-dock *,.dcr-card,.dcr-card::after,.dcr-card *,.dcr-card *::before,.dcr-card *::after{animation:none!important;transition:none!important}
}
@media(prefers-reduced-transparency:reduce){.dcr-card{background:var(--dcr-tip);backdrop-filter:none}}
@media(forced-colors:active){
  .dcr-card,.dcr-provider-switch{outline:1px solid ButtonText}
  .dcr-brand-color{display:none}
  .dcr-card .dcr-brand>svg,.dcr-dock-button[aria-expanded=true] .dcr-brand>svg:not(.dcr-check){opacity:1}
  .dcr-dock-button[aria-expanded=true]{outline:1px solid Highlight}
}
.dcr-brand:has(.dcr-check)+.dcr-score .dcr-chip-probability{padding-left:7px}

`;

    function Styles() {
      return h('style', null, CSS);
    }

    function resetScopeLabel(record, t) {
      return t(resetTypeLabelKey(record ? resetTypeOf(record) : null));
    }

    function fmtScheduleAbs(iso, localeId, precision) {
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return '';
      const options = { year: 'numeric', month: 'short', day: 'numeric' };
      if (precision !== 'date') {
        options.hour = '2-digit';
        options.minute = '2-digit';
      }
      try {
        return new Intl.DateTimeFormat(intlLocaleOf(localeId), options).format(date);
      } catch {
        return date.toISOString().slice(0, precision === 'date' ? 10 : 16).replace('T', ' ');
      }
    }

    function scheduleDaySuffix(iso, now, t) {
      const target = new Date(iso);
      const current = new Date(now);
      const sameDay = (a, b) => a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
      if (sameDay(target, current)) return t('scheduleToday');
      const tomorrow = new Date(current);
      tomorrow.setDate(tomorrow.getDate() + 1);
      return sameDay(target, tomorrow) ? t('scheduleTomorrow') : '';
    }

    function fmtClock(iso, localeId) {
      return new Intl.DateTimeFormat(intlLocaleOf(localeId), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso));
    }

    function fmtScheduleCompact(iso, localeId, precision, now, t) {
      const day = scheduleDaySuffix(iso, now, t).replace(/[（）()]/g, '') ||
        new Intl.DateTimeFormat(intlLocaleOf(localeId), { month: 'short', day: 'numeric' }).format(new Date(iso));
      return precision === 'date' ? day : day + ' ' + fmtClock(iso, localeId);
    }

    function scheduleTarget(next) {
      const window = next?.scheduleWindow;
      // A date window ends at the start of the following day.
      const deadline = next?.scheduleConstraint === 'deadline' && next.schedulePrecision !== 'date';
      return (deadline && window?.endAt) || window?.startAt || next?.effectiveAt || window?.endAt;
    }

    function scheduleDetail(next, localeId, now, t) {
      const deadline = next?.scheduleConstraint === 'deadline';
      const target = scheduleTarget(next);
      const at = target && Number.isFinite(Date.parse(target)) ? target : null;
      const text = at ? fmtScheduleCompact(at, localeId, next.schedulePrecision, now, t) : t('scheduleUnknown');
      return { deadline, at, text };
    }

    // A global event may still be limited to a plan, model family or window.
    // Keep this scope next to the affected event, never on the whole feed.
    function scopeDetails(record, t) {
      const scope = record?.scope;
      if (!scope) return '';
      const labels = [];
      if (scope.modelScope === 'gemini') labels.push('Gemini');
      if (scope.modelScope === 'third_party') labels.push(t('thirdParty'));
      if (scope.modelScope === 'all_models') labels.push(t('allModels'));
      if (scope.modelScope === 'named' && Array.isArray(scope.modelIds)) {
        for (const id of scope.modelIds) {
          if (typeof id === 'string' && /^[a-z\d][a-z\d._-]{0,63}$/i.test(id)) labels.push(id);
        }
      }
      if (Array.isArray(scope.plans)) {
        for (const plan of scope.plans) {
          if (typeof plan === 'string' && plan !== 'unknown' && plan !== 'all' && /^[a-z][a-z\d_-]{0,32}$/i.test(plan)) {
            labels.push(plan[0].toUpperCase() + plan.slice(1));
          }
        }
      }
      if (Array.isArray(scope.windows)) {
        if (scope.windows.includes('five_hour')) labels.push(t('fiveHour'));
        if (scope.windows.includes('weekly')) labels.push(t('weekly'));
      }
      return [...new Set(labels)].join(' · ');
    }

    function eventLabel(record, t) {
      const type = resetTypeOf(record);
      const scope = scopeDetails(record, t);
      if (scope && type === 'global') return scope;
      return [compactTypeLabel(type, t), scope].filter(Boolean).join(' · ');
    }

    function friendlyTime(at, localeId, now, t) {
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      if (dateKeyAt(at) === dateKeyAt(yesterday.getTime())) return t('yesterday') + ' ' + fmtClock(at, localeId);
      return fmtScheduleCompact(at, localeId, 'datetime', now, t);
    }

    // A timestamp is an instant. The API timeZone parameter separately controls
    // the interpretation of day-precision schedules. Never invent a clock for one.
    function zoneLabel(at, localeId, zone = resolveSummaryTimeZone()) {
      if (zone === 'Asia/Shanghai') return isZh(localeId) ? '北京时间' : 'Beijing time';
      if (zone === 'UTC' || zone === 'Etc/UTC') return 'UTC';
      try {
        const parts = new Intl.DateTimeFormat('en', { timeZone: zone, timeZoneName: 'shortOffset' })
          .formatToParts(new Date(at));
        const offset = parts.find(p => p.type === 'timeZoneName')?.value.replace('GMT', 'UTC');
        if (offset) return offset;
      } catch { /* Older WebViews may not support shortOffset. */ }
      return zone || (isZh(localeId) ? '本地时间' : 'Local time');
    }

    function timeDescription(at, localeId, sourceZone) {
      const date = new Date(at);
      if (!Number.isFinite(date.getTime())) return '';
      const zone = zoneLabel(date, localeId);
      const utc = date.toISOString().slice(0, 19).replace('T', ' ') + ' UTC';
      const lines = zone === 'UTC' ? [utc] : [fmtAbsExact(at, localeId) + ' ' + zone, utc];
      // OpenAPI distinguishes a fixed PST/PDT offset from daylight-aware PT.
      if (['PST', 'PDT', 'PT'].includes(sourceZone)) {
        const timeZone = sourceZone === 'PT' ? 'America/Los_Angeles'
          : sourceZone === 'PST' ? 'Etc/GMT+8' : 'Etc/GMT+7';
        try {
          const clock = new Intl.DateTimeFormat('en-GB', { timeZone, hourCycle: 'h23',
            hour: '2-digit', minute: '2-digit' }).format(date);
          lines.push(dateKeyAt(date.getTime(), timeZone) + ' ' + clock + ' ' + sourceZone);
        } catch { /* UTC and the user's local time remain available. */ }
      }
      return lines.join('\n');
    }

    function TimeLabel({ at, t, localeId, now, absolute, className, sourceZone, qualifier }) {
      if (!at) return h('span', { className }, t('noTime'));
      const title = [qualifier, timeDescription(at, localeId, sourceZone)].filter(Boolean).join(' · ');
      return h('time', { className, dateTime: at, title, 'aria-description': title },
        absolute || friendlyTime(at, localeId, now, t));
    }

    function compactTypeLabel(type, t) {
      if (type === 'global') return t('compactGlobal');
      if (type === 'banked') return t('compactBanked');
      if (type === 'global_and_banked') return t('compactGlobal') + ' / ' + t('compactBanked');
      return t('typeUnknown');
    }

    function ResetSummary({ data, t, localeId, now }) {
      const verdict = reportedVerdict(data, now);
      const answerKey = completionAnswerKey(verdict.completed);
      const completedTypeKeys = answerKey === 'todayYes' ? completedTypeLabelKeys(verdict.completed) : [];
      const completedTypes = completedTypeKeys.map(key => t(key));
      const events = completedTypeKeys.length === 1 ? todayCompletionEvents(data, now) : [];
      const event = events.length === 1 ? events[0] : null;
      if (event && scopeDetails(event.record, t)) completedTypes[0] = eventLabel(event.record, t);
      // An announcement is evidence for the day, but not an exact completion time.
      const completionAt = event && resetTypeLabelKey(event.type) === completedTypeKeys[0] &&
        event.time.field !== 'announcedAt' ? event.time.value : null;
      const next = verdict.scheduled ? data.nextScheduled : null;
      const { deadline, at, text } = scheduleDetail(next, localeId, now, t);
      const dateOnly = next?.schedulePrecision === 'date';
      const probability = verdict.percent === null ? '' : verdict.percent + '%';
      const bankedOnly = verdict.completed?.banked && !verdict.completed.global && !verdict.completed.unknown;
      const accessible = [bankedOnly ? t('bankedToday') : t('todayQuestion') + ' ' + t(answerKey), ...completedTypes,
        next ? [t('nextScheduleLabel'), resetScopeLabel(next, t), scopeDetails(next, t),
          deadline ? t('byTime') : '', text, probability].filter(Boolean).join(' · ') : t('noSchedule'),
      ].filter(Boolean).join(' · ');
      const statusText = t(bankedOnly ? 'bankedToday' :
        answerKey === 'todayYes' ? 'doneToday' : answerKey === 'todayNo' ? 'notYet' : 'todayUnknown');
      const timeProps = { t, localeId, now };
      const sameDay = at && dateKeyAt(at) === dateKeyAt(now);
      const when = sameDay && !dateOnly ? fmtClock(at, localeId) : text;
      const zh = isZh(localeId);
      const shortScope = event && scopeDetails(event.record, t) && completedTypes[0].length < 12;
      const inlineScope = shortScope && !completionAt && !bankedOnly;
      return h('section', { className: 'dcr-status-line', 'aria-label': accessible },
        h('div', { className: 'dcr-forecast' },
          h('h3', { className: 'dcr-reset-heading' },
            inlineScope && zh ? completedTypes[0] + ' ' : null,
            h('span', { className: 'dcr-reset-state', 'data-reset-state': answerKey }, statusText),
            inlineScope && !zh ? ' · ' + completedTypes[0] : null,
            bankedOnly && completionAt ? h(TimeLabel, { ...timeProps, className: 'dcr-reset-completion',
              at: completionAt, absolute: fmtClock(completionAt, localeId) }) : null,
            completedTypes.length && !inlineScope && !bankedOnly ? h('span', { className: 'dcr-reset-completion' },
              completedTypes.join(' · '),
              completionAt ? h(TimeLabel, { ...timeProps, className: 'dcr-completion-time', at: completionAt,
                absolute: fmtClock(completionAt, localeId) }) : null,
            ) : null,
          ),
        ),
        h('div', { className: 'dcr-outlook' },
          next ? [
            h('span', { key: 'scope', title: resetScopeLabel(next, t) }, eventLabel(next, t)),
            h('span', { key: 'time', className: 'dcr-forecast-time' },
              at ? (deadline ? t('byTime') : t('expectedShort')) + ' ' : '',
              at && !dateOnly ? h(TimeLabel, { ...timeProps, at, absolute: when, sourceZone: next.scheduleTimezone })
                : h('span', { title: at ? fmtScheduleAbs(at, localeId, 'date') : undefined }, text),
              at && zh && resetTypeOf(next) === 'global' ? ' 重置' : ''),
            probability ? h('span', { key: 'probability', className: 'dcr-forecast-probability', title: t('confidence') }, probability) : null,
          ] : h('span', null, t('noSchedule')),
        ),
      );
    }

    function RecordRow({ record, labelKey, at, t, localeId, now, provider }) {
      const type = resetTypeOf(record) || 'unknown';
      const posted = at && resetCompletionTime(record)?.field === 'announcedAt';
      const scope = scopeDetails(record, t);
      const kind = resetScopeLabel(record, t);
      const qualifier = posted ? t('posted') : type === 'banked' ? kind : t('confirmed');
      const exact = at ? timeDescription(at, localeId) : t('noTime');
      const title = [t(labelKey), kind, scope, at && qualifier, exact].filter(Boolean).join(' · ');
      const detail = record.detailUrl;
      const canLink = provider && typeof detail === 'string' && detail.startsWith(provider.site + '/') &&
        /^\/(?:zh\/)?history\/[a-z0-9.-]+(?:\?event=[a-z0-9_:-]+)?$/i.test(detail.slice(provider.site.length));
      return h('div', { className: 'dcr-record' },
        h(canLink ? 'a' : 'span', {
          className: 'dcr-summary-latest', title, 'aria-description': title,
          ...(canLink ? { href: detail, target: '_blank', rel: 'noopener noreferrer' } : {}),
        }, ScopeMark({ type, t, size: 15 }),
        h('span', { className: 'dcr-recent-kind' }, [kind, scope].filter(Boolean).join(' · ')),
        h(TimeLabel, { at, className: 'dcr-summary-value', localeId, t, now, qualifier })),
      );
    }

    function ResetHistory(props) {
      const entries = recentResetEntries(props.data, props.now);
      if (!entries.length) return null;
      return h('section', { className: 'dcr-recent', 'aria-label': props.t('compactRecent') },
        ...entries.map(entry => h(RecordRow, { key: entry.labelKey + ':' + entry.at, ...props, ...entry })),
      );
    }

    function postSource(record) {
      const source = record?.source;
      if (!source?.url || (source.origin && source.origin !== 'x')) return null;
      try {
        const url = new URL(source.url);
        if (url.protocol !== 'https:' || url.username || url.password || url.port ||
          !/^(www\.)?(x|twitter)\.com$/i.test(url.hostname)) return null;
        const match = /^\/(?:([a-z\d_]{1,15})|i\/web)\/status\/(\d+)\/?$/i.exec(url.pathname);
        if (!match || (source.postId && String(source.postId) !== match[2])) return null;
        const pathHandle = match[1]?.toLowerCase() === 'i' ? '' : match[1];
        const handle = String(source.handle || record.author?.handle || pathHandle || '').replace(/^@/, '');
        if (!/^[a-z\d_]{1,15}$/i.test(handle) ||
            (pathHandle && pathHandle.toLowerCase() !== handle.toLowerCase())) return null;
        const author = typeof record.author?.handle === 'string' &&
          record.author.handle.toLowerCase() === handle.toLowerCase() ? record.author : null;
        const isTibo = handle.toLowerCase() === 'thsottiaux';
        const name = (typeof author?.displayName === 'string' && author.displayName.trim()) ||
          (isTibo ? 'Tibo' : '@' + handle);
        return { url: url.origin + url.pathname, handle, name, isTibo, avatar: author?.avatarUrl };
      } catch {
        return null;
      }
    }

    function postCandidate(record) {
      const source = postSource(record);
      if (!source || ![record.text, record.translatedText].some((text) => typeof text === 'string' && text.trim())) {
        return null;
      }
      const postIso = Number.isFinite(Date.parse(record.announcedAt)) ? record.announcedAt : null;
      return { record, ...source, postIso, at: postIso ? Date.parse(postIso) : -Infinity };
    }

    function relatedRecordIds(record) {
      return Array.isArray(record.relatedRecordIds) ? record.relatedRecordIds : [];
    }

    function completionsWithoutPost(data) {
      return [data?.latestGlobal, data?.latestBanked].filter((record) =>
        record?.kind === 'reset_completed' &&
        (record.source?.origin === 'operator' || relatedRecordIds(record).length > 0) &&
        !postCandidate(record),
      );
    }

    function latestPost(data, relatedSchedules) {
      const direct = [data?.latestGlobal, data?.latestBanked, data?.nextScheduled];
      const completions = completionsWithoutPost(data);
      const linked = relatedSchedules.filter((record) =>
        record?.kind === 'reset_scheduled' && record.scheduleState === 'fulfilled' &&
        typeof record.announcedAt === 'string' && Number.isFinite(Date.parse(record.announcedAt)) &&
        completions.some((completion) => {
          if (record.completionRecordId) return record.completionRecordId === completion.id;
          return typeof record.id === 'string' && relatedRecordIds(completion).includes(record.id);
        }),
      );
      return [...direct, ...linked].map(postCandidate).filter(Boolean)
        .sort((left, right) => right.at - left.at)[0] || null;
    }

    function postTextParts(record, translationLang) {
      if (!record) return [];
      const original = typeof record.text === 'string' ? record.text.trim() : '';
      const translated = typeof record.translatedText === 'string'
        ? record.translatedText.trim()
        : '';
      const hasChineseTranslation = translationLang === POST_TRANSLATION_LANG && translated;
      const normalize = (value) => value.normalize('NFC').replace(/\s+/gu, ' ').trim();

      if (hasChineseTranslation && original && normalize(translated) !== normalize(original)) {
        return [
          { text: translated, lang: POST_TRANSLATION_LANG, original: false },
          { text: original, lang: 'en', original: true },
        ];
      }
      if (hasChineseTranslation) {
        return [{
          text: original || translated,
          lang: original ? 'en' : POST_TRANSLATION_LANG,
          original: false,
        }];
      }
      if (original) return [{ text: original, lang: 'en', original: false }];
      if (translated) return [{ text: translated, lang: 'en', original: false }];
      return [];
    }

    function selectedPostPart(parts, preferredLanguage) {
      return parts.find((part) => part.lang === preferredLanguage) || parts[0] || null;
    }

    // DSH ships multiple React versions. Setting the DOM property also works
    // on versions that do not yet forward a boolean inert attribute.
    function makeInert(value) {
      return element => { if (element) element.inert = value; };
    }

    // The paragraph keeps its intrinsic height. Only its viewport is clipped.
    // Measure actual wrapping, including localization and font-size changes.
    function PostText({ part, t, active }) {
      const [expanded, setExpanded] = useState(false);
      const [size, setSize] = useState(null);
      const paragraph = useRef(null);
      const shown = active && expanded;
      useLayoutEffect(() => {
        const text = paragraph.current;
        if (!text) return;
        const measure = () => {
          const line = parseFloat(getComputedStyle(text).lineHeight);
          if (!line || !text.clientWidth) return;
          const height = text.scrollHeight;
          const limit = Math.ceil(line * 3);
          setSize(old => old?.height === height && old.limit === limit ? old : { height, limit });
        };
        measure();
        if (typeof ResizeObserver !== 'function') return;
        const observer = new ResizeObserver(measure);
        observer.observe(text);
        return () => observer.disconnect();
      }, [part.text, shown]);

      const long = size && size.height > size.limit + 1;
      useLayoutEffect(() => {
        const text = paragraph.current;
        const viewport = text?.closest('.dcr-scroller');
        if (!shown || !viewport) return;
        let valid = true;
        const reveal = () => {
          if (!valid || !text.isConnected) return;
          const frame = viewport.getBoundingClientRect();
          const start = text.getBoundingClientRect();
          const lines = Math.min(start.height, 82, Math.max(24, frame.height - 36));
          const delta = Math.min(start.top - frame.top, start.top + lines - frame.bottom);
          if (delta > 1) viewport.scrollTop += delta;
        };
        const box = text.parentElement;
        box.getBoundingClientRect();
        const running = box.getAnimations?.() || [];
        if (running.length) Promise.allSettled(running.map(a => a.finished)).then(reveal);
        else reveal();
        return () => { valid = false; };
      }, [shown, size]);

      return h(React.Fragment, null,
        h('div', { className: 'dcr-post-body', 'data-expanded': shown,
          style: size ? { height: shown ? size.height : Math.min(size.height, size.limit) } : undefined },
          h('p', { className: 'dcr-post-text', lang: part.lang, key: part.lang, ref: paragraph,
            'aria-live': active ? 'polite' : 'off' }, part.text)),
        long ? h('button', {
          type: 'button', className: 'dcr-post-toggle', 'aria-expanded': shown,
          title: t(shown ? 'collapse' : 'expand'), onClick: () => setExpanded(!shown),
        }, t(shown ? 'collapse' : 'fullText')) : null,
      );
    }

    function SourcePost({ data, relatedSchedules = [], localeId, t, preferredLanguage, onLanguageChange,
      provider = PROVIDERS.codex, now = Date.now(), active = true }) {
      const item = latestPost(data, relatedSchedules);
      if (!item) return null;
      const textParts = postTextParts(item.record, POST_TRANSLATION_LANG);
      const part = selectedPostPart(textParts, preferredLanguage || (isZh(localeId) ? POST_TRANSLATION_LANG : 'en'));
      if (!part) return null;
      const alternate = textParts.find(candidate => candidate.lang !== part.lang);
      const label = t('openPost', { author: item.name });
      const avatarUrl = item.isTibo ? TIBO_AVATAR_DATA_URI
        : typeof item.avatar === 'string' && /^\/news\/avatars\/[a-f\d]{16,64}\.webp$/i.test(item.avatar)
          ? provider.site + item.avatar : null;
      const languageLabel = t(part.original ? 'showTranslation' : 'showOriginal');
      return h('article', { className: 'dcr-source-post', 'aria-label': item.name },
        h('div', { className: 'dcr-byline' },
          h('a', { className: 'dcr-post-author dcr-external-link', href: item.url, target: '_blank',
            rel: 'noopener noreferrer', title: label, 'aria-description': label },
            h('span', { className: 'dcr-avatar-wrap', 'aria-hidden': true,
              'data-initial': item.name.replace(/^@/, '').slice(0, 1).toUpperCase() },
              avatarUrl ? h('img', {
                key: avatarUrl, className: 'dcr-post-avatar', src: avatarUrl, alt: '', width: 20, height: 20,
                referrerPolicy: 'no-referrer', onError: event => { event.currentTarget.hidden = true; },
              }) : null),
            h('span', { className: 'dcr-author-name' }, item.name),
            item.postIso ? h(TimeLabel, {
              at: item.postIso, className: 'dcr-post-time', localeId, now, t, qualifier: t('posted'),
            }) : null),
          alternate ? h('button', {
            type: 'button', className: 'dcr-post-language', 'aria-label': languageLabel, title: languageLabel,
            onClick: () => onLanguageChange?.(alternate.lang),
          }, h(IconTranslate)) : null),
        h(PostText, { key: item.url, part, t, active }));
    }

    function secondsToRetry(status, now) {
      return Math.max(0, Math.ceil(((status.retryAt || 0) - now) / 1000));
    }

    function ErrorBox({ status, t, onRetry, now }) {
      const wait = secondsToRetry(status, now);
      const message = status.entry ? t('previousData') : wait ? '' : status.error?.message;
      return h('div', { className: 'dcr-error' },
        h('span', { className: 'dcr-error-icon' }, h(IconAlert, { size: 18 })),
        h('div', { className: 'dcr-error-main' },
          h('div', { className: 'dcr-error-title', role: 'alert' }, t(status.entry ? 'errorStale' : 'errorTitle')),
          message ? h('div', { className: 'dcr-error-text' }, message) : null,
          wait ? h('div', { className: 'dcr-error-text' }, t('limited')) : null,
        ),
        wait ? null : h('button', {
          type: 'button', className: 'dcr-btn', onClick: onRetry, disabled: !onRetry,
        }, t('retry')),
      );
    }

    function LoadingState({ t }) {
      return h('div', { className: 'dcr-loading', role: 'status' },
        h('span', null, t('loading')),
      );
    }

    const providerList = Object.values(PROVIDERS);
    // Shared by the empty and active conversation slots on this page only.
    const sourceChoice = createStore(null);

    // Today’s scored forecast leads, followed by same-day news (including
    // completions). Retain later schedules without letting them jump the queue.
    // Compare displayed percentages so a visible tie always breaks by name.
    function orderedProviders(statuses, signals, now) {
      const today = dateKeyAt(now);
      const sameDay = time => !!time && dateKeyAt(time) === today;
      const rank = providerList.map(provider => {
        const signal = signals[provider.id];
        const data = !statuses[provider.id].error && statuses[provider.id].entry?.data;
        const pending = signal.kind === 'forecast' || signal.kind === 'scheduled';
        const next = pending ? data?.nextScheduled : null;
        // A post made today does not imply that an undated reset is due today.
        const due = sameDay(scheduleTarget(next));
        const news = [data?.latestGlobal, data?.latestBanked, next]
          .some(record => sameDay(record?.announcedAt) && Date.parse(record.announcedAt) <= now);
        const scored = due && signal.kind === 'forecast';
        const tier = scored ? 0 : signal.confirmed || news || due ? 1 : pending ? 2
          : signal.kind === 'loading' ? 4 : 3;
        return { provider, tier, percent: scored ? parseInt(signal.chance, 10) : 0 };
      });
      rank.sort((a, b) => a.tier - b.tier || b.percent - a.percent ||
        a.provider.label.localeCompare(b.provider.label, 'en'));
      const order = rank.map(row => row.provider);
      const revisions = providerList.map(({ id }) => {
        const entry = statuses[id].entry;
        return [entry?.revision ?? 0, scheduleExpiry(entry?.data.nextScheduled) < now];
      });
      return { order, revision: JSON.stringify([today, ...revisions]) };
    }

    function stepSource(event, current, order, onSelect) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const index = order.findIndex(item => item.id === current);
      let target;
      switch (event.key) {
        case 'Home': target = order[0]; break;
        case 'End': target = order[order.length - 1]; break;
        case 'ArrowRight': target = order[(index + 1) % order.length]; break;
        case 'ArrowLeft': target = order[(index + order.length - 1) % order.length]; break;
        default: return;
      }
      event.preventDefault();
      event.stopPropagation();
      onSelect(target.id);
    }

    // A stale snapshot may remain useful in the panel. Never present its
    // previous forecast or completion as a live signal in the composer.
    // Only a pending event provides a forecast. A completed post's confidence
    // measures the source's interpretation, never a future quota reset.
    function dockSignal(status, t, now, localeId) {
      if (status.error || status.phase === 'error') return { kind: 'error', text: t('loadFailed'),
        detail: status.entry ? t('errorStale') + ' · ' + t('previousData') : t('errorTitle') };
      if (!status.entry) return { kind: 'loading', text: t('loading') };
      const data = status.entry.data;
      const verdict = reportedVerdict(data, now);
      const confirmed = hasCompletion(verdict.completed);
      const next = data.nextScheduled;
      const cardOnly = confirmed && verdict.completed.banked && !verdict.completed.global && !verdict.completed.unknown;
      const completionLabel = confirmed ? t(cardOnly ? 'bankedToday' : 'confirmed') : '';
      const completion = !confirmed || cardOnly ? completionLabel :
        [completionLabel, ...todayCompletionEvents(data, now).map(event =>
          [resetScopeLabel(event.record, t), scopeDetails(event.record, t)].filter(Boolean).join(' · '))].join(' · ');
      if (verdict.scheduled) {
        const timing = scheduleDetail(next, localeId, now, t);
        const when = (timing.deadline ? t('byTime') + ' ' : '') + timing.text;
        const chance = verdict.percent === null ? '' : verdict.percent + '%';
        const forecast = [t(chance ? 'compactForecast' : 'scheduled'), resetScopeLabel(next, t),
          scopeDetails(next, t), when, chance].filter(Boolean).join(' · ');
        return {
          kind: chance ? 'forecast' : 'scheduled', text: chance || t('scheduled'),
          detail: [completion, forecast].filter(Boolean).join(' / '),
          type: verdict.type, confirmed, completionLabel, chance,
        };
      }
      if (confirmed) return { kind: 'confirmed', text: completionLabel, detail: completion, confirmed, completionLabel };
      if (confirmed === null) return { kind: 'unknown', text: t('compactUnknown') };
      const latest = recentResetEntries(data, now)[0];
      const recent = latest?.at && [t('compactRecent'), resetScopeLabel(latest.record, t), scopeDetails(latest.record, t),
        resetCompletionTime(latest.record)?.field === 'announcedAt' ? t('posted') : '',
        fmtAbsCompact(latest.at, localeId)].filter(Boolean).join(' · ');
      return { kind: 'idle', text: t('noPlan'), detail: [t('noSchedule'), recent].filter(Boolean).join(' / ') };
    }

    // Paths adapted from @lobehub/icons-static-svg. See THIRD_PARTY_NOTICES.md.
    const marks = {
      codex: 'M8.086.457a6.105 6.105 0 013.046-.415c1.333.153 2.521.72 3.564 1.7a.117.117 0 00.107.029c1.408-.346 2.762-.224 4.061.366l.063.03.154.076c1.357.703 2.33 1.77 2.918 3.198.278.679.418 1.388.421 2.126a5.655 5.655 0 01-.18 1.631.167.167 0 00.04.155 5.982 5.982 0 011.578 2.891c.385 1.901-.01 3.615-1.183 5.14l-.182.22a6.063 6.063 0 01-2.934 1.851.162.162 0 00-.108.102c-.255.736-.511 1.364-.987 1.992-1.199 1.582-2.962 2.462-4.948 2.451-1.583-.008-2.986-.587-4.21-1.736a.145.145 0 00-.14-.032c-.518.167-1.04.191-1.604.185a5.924 5.924 0 01-2.595-.622 6.058 6.058 0 01-2.146-1.781c-.203-.269-.404-.522-.551-.821a7.74 7.74 0 01-.495-1.283 6.11 6.11 0 01-.017-3.064.166.166 0 00.008-.074.115.115 0 00-.037-.064 5.958 5.958 0 01-1.38-2.202 5.196 5.196 0 01-.333-1.589 6.915 6.915 0 01.188-2.132c.45-1.484 1.309-2.648 2.577-3.493.282-.188.55-.334.802-.438.286-.12.573-.22.861-.304a.129.129 0 00.087-.087A6.016 6.016 0 015.635 2.31C6.315 1.464 7.132.846 8.086.457zm-.804 7.85a.848.848 0 00-1.473.842l1.694 2.965-1.688 2.848a.849.849 0 001.46.864l1.94-3.272a.849.849 0 00.007-.854l-1.94-3.393zm5.446 6.24a.849.849 0 000 1.695h4.848a.849.849 0 000-1.696h-4.848z',
      antigravity: 'M21.751 22.607c1.34 1.005 3.35.335 1.508-1.508C17.73 15.74 18.904 1 12.037 1 5.17 1 6.342 15.74.815 21.1c-2.01 2.009.167 2.511 1.507 1.506 5.192-3.517 4.857-9.714 9.715-9.714 4.857 0 4.522 6.197 9.714 9.715z',
    };

    const masks = Object.fromEntries(Object.entries(marks).map(([id, path]) => {
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill-rule="evenodd" d="' + path + '"/></svg>';
      return [id, 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'];
    }));

    function ProviderGlyph({ id, dot, checked, colored }) {
      return h('span', { className: 'dcr-brand', 'aria-hidden': true, 'data-dot': dot, 'data-brand': id },
        h('svg', { viewBox: '0 0 24 24', width: 16, height: 16, fill: 'currentColor' },
          h('path', { fillRule: 'evenodd', d: marks[id] })),
        colored ? h('span', { className: 'dcr-brand-color', style: { maskImage: masks[id] } }) : null,
        checked ? h('svg', { className: 'dcr-check', viewBox: '0 0 12 12', width: 11, height: 11 },
          h('circle', { cx: 6, cy: 6, r: 5.5, fill: 'currentColor' }),
          h('path', { d: 'm3.3 6.1 1.8 1.8 3.7-4', ...strokeProps, stroke: 'white', strokeWidth: 1.55 })) : null,
      );
    }

    function ServiceHeader({ selected, signals, order, onSelect, t, panelId }) {
      const [peek, setPeek] = useState(null);
      const next = order[(order.findIndex(item => item.id === selected) + 1) % order.length];
      const label = t('switchProvider', { provider: next.label });
      const summary = signals[next.id].detail || signals[next.id].text;
      return h('header', { className: 'dcr-head' },
        h(ProviderGlyph, { id: selected, colored: true }),
        h('span', { className: 'dcr-names', 'aria-live': 'polite', 'aria-atomic': true },
          ...providerList.map(item => h('span', {
            key: item.id, className: 'dcr-service-name', 'data-name': item.id,
            id: panelId + '-name-' + item.id, 'aria-hidden': selected !== item.id,
          }, item.label))),
        h('button', {
          type: 'button', className: 'dcr-provider-switch', 'data-target': next.id,
          'aria-label': label, 'aria-description': summary,
          'aria-controls': panelId + '-feeds', 'data-peek': peek === next.id,
          onPointerEnter: event => { if (event.pointerType !== 'touch') setPeek(next.id); },
          onPointerLeave: () => setPeek(null),
          // WebKit drops focus on a cancelled mouse press without this.
          onMouseDown: event => { if (event.button === 0) event.preventDefault(); },
          onClick: () => { setPeek(null); onSelect(next.id); },
          onKeyDown: event => stepSource(event, selected, order, id => { setPeek(null); onSelect(id); }),
        },
        h('span', { className: 'dcr-switch-face', 'aria-hidden': true },
          h('span', { className: 'dcr-switch-label' }, h('span', null, next.label)),
          h(ProviderGlyph, { id: next.id, colored: true }))),
      );
    }

    // Keep the real button and both documents stationary. Only the decorative
    // marks fly. One reversible timeline controls the names, marks and reveal.
    function beginSwap(card, from, to) {
      const find = selector => card.querySelector(selector);
      const box = card.getBoundingClientRect();
      if (!box.width || !box.height || !card.animate) return null;
      const sx = card.offsetWidth / box.width;
      const sy = card.offsetHeight / box.height;
      const center = element => {
        const r = element.getBoundingClientRect();
        return {
          x: (r.left + r.width / 2 - box.left) * sx,
          y: (r.top + r.height / 2 - box.top) * sy,
          size: r.width * sx,
        };
      };
      const mainMark = find('.dcr-head > .dcr-brand');
      const targetMark = find('.dcr-provider-switch .dcr-brand');
      const primary = center(mainMark);
      const target = center(targetMark);
      const overlay = find('.dcr-transit');
      const wave = find('.dcr-wave');
      const radius = Math.hypot(Math.max(target.x, card.offsetWidth - target.x),
        Math.max(target.y, card.offsetHeight - target.y)) + 2;
      const duration = 434;
      const effects = [];
      const run = (node, frames, easing = 'linear') => {
        const effect = node.animate(frames, { duration, easing, fill: 'both' });
        effects.push(effect);
        return effect;
      };
      const hold = (node, style) => run(node, [style, style]);
      const curve = 'cubic-bezier(.28,.09,.19,1)';
      const visible = { visibility: 'visible' };
      const clock = hold(overlay, visible);
      hold(mainMark, { opacity: 0 });
      hold(targetMark, { opacity: 0 });
      const pane = id => find('.dcr-content[data-provider="' + id + '"]');
      const oldPage = pane(from);
      const newPage = pane(to);
      const rect = newPage.getBoundingClientRect();
      const x = target.x - (rect.left - box.left) * sx;
      const y = target.y - (rect.top - box.top) * sy;
      const circle = r => 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)';
      hold(oldPage, { ...visible, zIndex: 1 });
      const face = { ...visible, zIndex: 2, backgroundColor: getComputedStyle(card).getPropertyValue('--dcr-tip') };
      run(newPage, [{ ...face, clipPath: circle(21) }, { ...face, clipPath: circle(radius) }], curve);
      Object.assign(wave.style, { width: radius * 2 + 'px', height: radius * 2 + 'px',
        left: target.x - radius + 'px', top: target.y - radius + 'px' });
      run(wave, [
        { transform: 'scale(' + 21 / radius + ')', opacity: 0 },
        { opacity: 1, offset: .17 }, { opacity: .96, offset: .77 },
        { transform: 'scale(1)', opacity: 0 },
      ], curve);
      const name = id => find('.dcr-service-name[data-name="' + id + '"]');
      run(name(from), [
        { opacity: 1, transform: 'translate(0)', easing: 'ease-out' },
        { opacity: 0, transform: 'translate(4px,-2px)', offset: .12 },
        { opacity: 0, transform: 'translate(4px,-2px)' },
      ]);
      run(name(to), [
        { opacity: 0, transform: 'translate(7px,1px)' },
        { opacity: 0, transform: 'translate(7px,1px)', offset: .633, easing: 'cubic-bezier(.18,.73,.22,1)' },
        { opacity: 1, transform: 'translate(0)' },
      ]);
      const fly = (id, a, b, bend, emphasis) => {
        const frames = Array.from({ length: 45 }, (_, i) => {
          const u = Math.min(1, i / 37);
          const t = u * u / (u * u + (1 - u) ** 3);
          const arc = Math.sin(Math.PI * t);
          const left = a.x + (b.x - a.x) * t - 12;
          const top = a.y + (b.y - a.y) * t + arc * bend - 12;
          const size = a.size + (b.size - a.size) * t + arc * emphasis;
          return { transform: 'translate3d(' + left + 'px,' + top + 'px,0) scale(' + size / 24 + ')' };
        });
        run(overlay.querySelector('[data-brand="' + id + '"]'), frames);
      };
      const sign = from === 'codex' ? 1 : -1;
      fly(from, primary, target, 11 * sign, -4);
      fly(to, target, primary, -10 * sign, 1);
      run(find('.dcr-switch-face'), [
        { opacity: 1 }, { opacity: .15, offset: .33 },
        { opacity: .15, offset: .62 }, { opacity: 1 },
      ]);
      hold(find('.dcr-switch-label'), { opacity: 0 });
      const cancel = () => {
        clock.onfinish = null;
        effects.forEach(effect => effect.cancel());
      };
      clock.onfinish = cancel;
      return { clock, cancel, reverse: () => effects.forEach(effect => effect.reverse()) };
    }

    function useServiceMotion(panelRef, selected, visible) {
      const previous = useRef(null);
      const motion = useRef(null);
      useLayoutEffect(() => {
        const prior = previous.current;
        previous.current = visible ? selected : null;
        const card = panelRef.current;
        if (!visible || !card || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
          motion.current?.cancel();
          motion.current = null;
          return;
        }
        if (!prior || prior === selected) return;
        const running = motion.current;
        if (running?.clock.playState === 'running') {
          if (running.clock.currentTime > 0) running.reverse();
          else running.cancel();
          return;
        }
        running?.cancel();
        motion.current = beginSwap(card, prior, selected);
      }, [panelRef, selected, visible]);
      useLayoutEffect(() => () => motion.current?.cancel(), []);
    }

    function useClaudeStatusRow(slotRef) {
      const [row, setRow] = useState(null);
      useLayoutEffect(() => {
        const seat = slotRef.current?.closest('[data-composer-seat]');
        if (!seat) return undefined;
        const theme = 'data-dsh-claude-style';
        const placement = 'data-dsh-claude-stats-position';
        const ring = 'data-dsh-claude-meter-ring';
        const meter = 'data-dsh-claude-context-meter';
        const hiddenMeter = 'data-dsh-claude-meter-hidden';
        const inlineStats = 'data-dsh-claude-inline-stats';
        let observingSeat = false;
        const sync = () => {
          const active = document.body.hasAttribute(theme);
          if (active !== observingSeat) {
            observingSeat = active;
            composeObserver.disconnect();
            if (active) {
              composeObserver.observe(seat, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: [ring, meter, hiddenMeter, inlineStats],
              });
            }
          }
          if (!active) {
            setRow(null);
            return;
          }
          // The theme draws the context meter within its composer model slot.
          // Its optional inline/footer statistics supply their own visible line.
          const position = document.body.getAttribute(placement);
          const stats = position === 'inline' || position === 'footer'
            ? seat.querySelector(`[${inlineStats}]`)
            : null;
          const context = seat.querySelector(`[${ring}]`) ?? seat.querySelector(`[${meter}]:not([${hiddenMeter}])`);
          setRow(stats ?? context?.parentElement ?? null);
        };
        const composeObserver = new MutationObserver(sync);
        const themeObserver = new MutationObserver(sync);
        themeObserver.observe(document.body, { attributes: true, attributeFilter: [theme, placement] });
        sync();
        return () => {
          composeObserver.disconnect();
          themeObserver.disconnect();
        };
      }, [slotRef]);
      return row;
    }

    function DockButton({ provider, signals, open, statusRow, panelId, onOpen, t }) {
      const { id, label } = provider;
      const signal = signals[id];
      const scoreRef = useRef(null);
      const lastWidth = useRef(null);
      // Only interpolate the space. Never carry a previous percentage over
      // to the next service, even for one frame of an interrupted switch.
      useLayoutEffect(() => {
        const score = scoreRef.current;
        if (!score) return;
        const end = score.firstElementChild?.getBoundingClientRect().width || 0;
        const previous = lastWidth.current;
        lastWidth.current = end;
        if (!score.animate || previous === null || previous === end) return;
        const running = score.getAnimations();
        const start = running.length ? score.getBoundingClientRect().width : previous;
        running.forEach(animation => animation.cancel());
        if (!open || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
        score.animate([{ width: start + 'px' }, { width: end + 'px' }],
          { duration: 240, easing: 'cubic-bezier(.19,1,.22,1)' });
      }, [open, signal.chance, signal.confirmed]);
      const descriptions = [provider, ...providerList.filter(item => item !== provider)].map(item =>
        t('statusOf', { provider: item.label }) + ' · ' + (signals[item.id].detail || signals[item.id].text));
      const dot = ['scheduled', 'error'].includes(signal.kind) ? signal.kind : undefined;
      return h('button', {
        type: 'button',
        className: statusRow ? 'dcr-dock-button dcr-status-button' : 'dcr-dock-button',
        'data-provider': id, 'data-signal': signal.kind,
        'aria-label': [t('title'), label, signal.completionLabel, signal.chance].filter(Boolean).join(' · '),
        'aria-description': descriptions[0], title: descriptions.join('\n'),
        'aria-haspopup': 'dialog', 'aria-expanded': open,
        'aria-controls': open ? panelId : undefined,
        // WebKit may focus the host's composer between mousedown and
        // click, closing the menu just before the same click reopens it.
        onMouseDown: event => { if (event.button === 0) event.preventDefault(); },
        onClick: event => onOpen(event?.detail > 0),
      }, h(ProviderGlyph, { key: id, id, dot, checked: signal.confirmed, colored: true }),
      h('span', { className: 'dcr-score', ref: scoreRef },
        signal.chance ? h('span', { key: id, className: 'dcr-chip-probability' }, signal.chance) : null));
    }

    function useDockTime(open, codex, antigravity) {
      const [, tick] = useState(0);
      useEffect(() => {
        let timer;
        const arm = () => {
          const at = Date.now();
          const midnight = new Date(at);
          midnight.setHours(24, 0, 0, 0);
          let next = midnight.getTime();
          for (const status of [codex, antigravity]) {
            const data = status.entry?.data;
            const record = data?.nextScheduled;
            const times = [scheduleExpiry(record), Date.parse(scheduleTarget(record) || '')];
            for (const done of [data?.latestGlobal, data?.latestBanked]) {
              if (done) times.push(Date.parse(resetCompletionTime(done)?.value || ''));
            }
            for (const candidate of times) {
              if (Number.isFinite(candidate) && candidate >= at) next = Math.min(next, candidate);
            }
            // Only a visible retry countdown needs a second-by-second clock.
            if (open && status.retryAt > at) next = Math.min(next, status.retryAt, at + 1000);
          }
          timer = setTimeout(() => { tick(value => value + 1); arm(); }, next - at + 20);
        };
        arm();
        return () => clearTimeout(timer);
      }, [open, codex, antigravity]);
      return Date.now();
    }

    function FeedPane({ provider, status, active, panelId, lang, ...props }) {
      const feed = feeds[provider.id];
      const relatedSchedules = useSyncExternalStore(feed.relatedSchedulesStore.subscribe, feed.relatedSchedulesStore.getSnapshot);
      const language = useSyncExternalStore(feed.postLanguage.subscribe, feed.postLanguage.getSnapshot);
      const busy = status.phase === 'loading' || status.phase === 'refreshing';
      const data = status.entry?.data;
      const display = { ...props, data, provider, active };
      return h('div', {
        id: panelId + '-panel-' + provider.id, role: 'group', className: 'dcr-content',
        'data-provider': provider.id, 'aria-labelledby': panelId + '-name-' + provider.id,
        'aria-hidden': !active, ref: makeInert(!active), 'aria-busy': busy,
        tabIndex: active ? 0 : -1,
      },
      status.error ? h(ErrorBox, { status, t: props.t, now: props.now,
        onRetry: busy ? null : () => feed.ensureStatus(lang, true) }) : null,
      busy && !data ? h(LoadingState, { t: props.t }) : null,
      data ? h(ResetSummary, display) : null,
      data && !data.latestGlobal && !data.latestBanked && !data.nextScheduled
        ? h('div', { className: 'dcr-empty' }, h(ResetGlyph, { size: 16 }), props.t('noResetSummary')) : null,
      data ? h(SourcePost, {
        ...display, relatedSchedules, preferredLanguage: language,
        onLanguageChange: feed.postLanguage.set,
      }) : null,
      data ? h(ResetHistory, display) : null);
    }

    function ResetRadarDock(props) {
      const locale = props.locale;
      const t = useMemo(() => makeT(props.t || ((key) => key)), [props.t]);
      const subscribeLocale = useCallback((cb) => locale.subscribe(cb), [locale]);
      const getLocaleSnapshot = useCallback(() => locale.getSnapshot(), [locale]);
      useSyncExternalStore(subscribeLocale, getLocaleSnapshot);
      const localeId = localeIdOf(locale);
      const lang = siteLangOf(localeId);
      const choice = useSyncExternalStore(sourceChoice.subscribe, sourceChoice.getSnapshot);
      const [reading, setReading] = useState(null);
      const [pointer, setPointer] = useState(false);
      const statuses = {
        codex: useSyncExternalStore(feeds.codex.statusStore.subscribe, feeds.codex.statusStore.getSnapshot),
        antigravity: useSyncExternalStore(feeds.antigravity.statusStore.subscribe, feeds.antigravity.statusStore.getSnapshot),
      };
      const [open, setOpen] = useState(false);
      const [position, setPosition] = useState(null);
      const [noticePermission, setNoticePermission] = useState(notificationPermission);
      useEffect(() => {
        if (!open) return undefined;
        const sync = () => setNoticePermission(notificationPermission());
        sync();
        window.addEventListener('focus', sync);
        return () => window.removeEventListener('focus', sync);
      }, [open]);
      const slotRef = useRef(null);
      const statusRow = useClaudeStatusRow(slotRef);
      const triggerRef = useRef(null);
      const panelRef = useRef(null);
      const panelId = useRef('dcr-popover-' + Math.random().toString(36).slice(2)).current;
      const now = useDockTime(open, statuses.codex, statuses.antigravity);
      const signals = {
        codex: dockSignal(statuses.codex, t, now, localeId),
        antigravity: dockSignal(statuses.antigravity, t, now, localeId),
      };
      const { order, revision } = orderedProviders(statuses, signals, now);
      const chooseSource = id => {
        setReading(id);
        sourceChoice.set({ id, revision });
      };
      // New reports determine the default, but cannot interrupt an open post.
      const preferred = choice?.revision === revision ? choice.id : order[0].id;
      const selected = (open || position) && reading ? reading : preferred;
      const provider = PROVIDERS[selected];
      const status = statuses[selected];
      const feed = feeds[selected];
      const busy = status.phase === 'loading' || status.phase === 'refreshing';
      const data = status.entry?.data;
      const fetchedAt = status.entry?.at;
      const wait = secondsToRetry(status, now);
      const remaining = wait < 60 ? t('seconds', { n: wait })
        : Math.floor(wait / 60) + ':' + String(wait % 60).padStart(2, '0');
      const cooldown = wait ? t('refreshLimited', { n: remaining }) : null;
      const refreshLabel = t('refresh', { provider: provider.label });
      const refreshTitle = fetchedAt
        ? t('refreshFetched', { provider: provider.label, time: fmtAbs(new Date(fetchedAt).toISOString(), localeId) })
        : refreshLabel;
      const refresh = () => feed.ensureStatus(lang, true);

      useEffect(() => {
        const release = providerList.map(({ id }) => feeds[id].retainStatusPolling(lang));
        return () => release.forEach((stop) => stop());
      }, [lang]);

      useEffect(() => {
        if (open) feed.ensureStatus(lang, false);
      }, [open, lang, feed]);

      const closeToTrigger = useCallback(() => {
        setOpen(false);
        triggerRef.current?.querySelector('button')?.focus({ preventScroll: true });
      }, []);

      // Focus only after portal layout. Conceal the exiting menu from keyboard navigation.
      const positioned = position !== null;
      useLayoutEffect(() => {
        if (panelRef.current) panelRef.current.inert = !open;
        if (!open || !positioned) return;
        const activePanel = panelRef.current?.querySelector('.dcr-scroller');
        if (activePanel) activePanel.scrollTop = 0;
        panelRef.current?.querySelector('.dcr-provider-switch')?.focus({ preventScroll: true });
      }, [open, positioned, selected]);
      useServiceMotion(panelRef, selected, open && positioned);

      useEffect(() => {
        if (!open) return undefined;
        const outside = (event) => {
          if (panelRef.current?.contains(event.target) || triggerRef.current?.contains(event.target)) return;
          setOpen(false);
        };
        const onKeyDown = (event) => {
          if (event.key !== 'Escape' || event.isComposing) return;
          event.preventDefault();
          event.stopPropagation();
          closeToTrigger();
        };
        document.addEventListener('pointerdown', outside, true);
        document.addEventListener('focusin', outside, true);
        document.addEventListener('keydown', onKeyDown, true);
        return () => {
          document.removeEventListener('pointerdown', outside, true);
          document.removeEventListener('focusin', outside, true);
          document.removeEventListener('keydown', onKeyDown, true);
        };
      }, [open, closeToTrigger]);

      // Hold the portal through its exit. A second click reverses the same
      // CSS transition and cancels this cleanup, without adding another menu.
      useLayoutEffect(() => {
        if (!open) {
          if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            setPosition(null);
            return undefined;
          }
          const cleanup = setTimeout(() => setPosition(null), 165);
          return () => clearTimeout(cleanup);
        }
        let placement;
        const updatePosition = () => {
          const trigger = triggerRef.current;
          const panel = panelRef.current;
          if (!trigger || !panel) return;
          const viewport = window.visualViewport;
          const leftEdge = (viewport?.offsetLeft ?? 0) + 8;
          const viewportWidth = viewport?.width ?? window.innerWidth;
          const width = Math.max(1, Math.min(324, viewportWidth - 16));
          const maxLeft = leftEdge + viewportWidth - width - 16;
          const rect = trigger.getBoundingClientRect();
          // DSH centers the row and Claude Style right-aligns it. If only
          // the score changes width, move the tip, not the user's target.
          const center = rect.left + rect.width / 2;
          if (!placement || placement.viewportWidth !== viewportWidth ||
              Math.abs(center - placement.center) > Math.abs(rect.width - placement.width) / 2 + .5) {
            const origin = statusRow ? rect.right - width + 10 : rect.left - 10;
            placement = { viewportWidth, center, width: rect.width, origin };
          }
          const left = Math.max(leftEdge, Math.min(placement.origin, maxLeft));
          const anchor = Math.max(20, Math.min(width - 20, center - left));
          const inset = parseFloat(getComputedStyle(panel).getPropertyValue('--dsh-frame-overlay-top')) || 0;
          const minTop = (viewport?.offsetTop ?? 0) + Math.max(8, inset);
          const bottom = (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight) - 8;
          const roomAbove = rect.top - minTop - 11;
          const roomBelow = bottom - rect.bottom - 11;
          const above = roomAbove >= 215 || roomAbove >= roomBelow;
          const available = above ? roomAbove : roomBelow;
          const compact = available < 168;
          const side = compact ? 'compact' : above ? 'above' : 'below';
          const maxHeight = Math.max(1, compact ? bottom - minTop : available);
          const style = { left, width, maxHeight, '--anchor': anchor + 'px' };
          if (compact) style.top = minTop;
          else if (above) style.bottom = window.innerHeight - rect.top + 11;
          else style.top = rect.bottom + 11;
          setPosition(previous => previous?.side === side &&
            Object.keys(style).every(key => style[key] === previous.style[key]) ? previous : { side, style });
        };
        updatePosition();
        window.addEventListener('resize', updatePosition);
        window.addEventListener('scroll', updatePosition, true);
        const viewport = window.visualViewport;
        viewport?.addEventListener('resize', updatePosition);
        viewport?.addEventListener('scroll', updatePosition);
        // Observing the panel itself creates a sizing feedback loop in WebKit.
        const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(updatePosition) : null;
        if (observer && triggerRef.current) {
          observer.observe(triggerRef.current);
          const seat = triggerRef.current.closest('[data-composer-seat]');
          if (seat) observer.observe(seat);
        }
        return () => {
          window.removeEventListener('resize', updatePosition);
          window.removeEventListener('scroll', updatePosition, true);
          viewport?.removeEventListener('resize', updatePosition);
          viewport?.removeEventListener('scroll', updatePosition);
          observer?.disconnect();
        };
      }, [open, statusRow]);

      const onOpen = mouse => {
        if (open) {
          closeToTrigger();
          return;
        }
        setPointer(mouse);
        setReading(selected);
        setOpen(true);
      };
      // Preserve the actual button across changes, including while it has
      // keyboard focus. Its mark, text, tooltip and accessible name agree.
      const trigger = h('div', {
        ref: triggerRef, className: statusRow ? 'dcr-dock dcr-status-row' : 'dcr-dock',
      }, h(DockButton, { provider, signals, open, statusRow, panelId, onOpen, t }));

      const source = t('dataSource') + ' · ' + provider.label;
      const sourceTitle = [source, t('localTimeZone', { zone: resolveSummaryTimeZone(data?.timeZone) || '-' }),
        fetchedAt ? t('fetchedAt', { time: timeDescription(fetchedAt, localeId) }) : '',
      ].filter(Boolean).join(' · ');
      const freshness = cooldown || (fetchedAt
        ? zoneLabel(fetchedAt, localeId) + ' · ' + t('compactUpdated', { time: fmtClock(fetchedAt, localeId) })
        : source);
      const menu = (open || position) ? h('section', {
        ref: panelRef, id: panelId, className: 'dcr-card', role: 'dialog', 'aria-hidden': !open,
        'data-pointer': pointer,
        onPointerDownCapture: () => setPointer(true),
        onKeyDownCapture: () => setPointer(false),
        'aria-label': t('title'), 'data-provider': selected, 'data-side': position?.side, style: position?.style,
      },
      h(ServiceHeader, { selected, signals, order, onSelect: chooseSource, t, panelId }),
      h('span', { className: 'dcr-transit', 'aria-hidden': true },
        h('span', { className: 'dcr-wave' }),
        ...providerList.map(item => h(ProviderGlyph, { key: item.id, id: item.id, colored: true }))),
      h('div', { className: 'dcr-scroller', id: panelId + '-feeds' },
        h('div', { className: 'dcr-stack' },
          ...providerList.map(item => h(FeedPane, {
            key: item.id, provider: item, active: item.id === selected, status: statuses[item.id],
            t, localeId, lang, panelId, now,
          })))),
      h('footer', { className: 'dcr-foot' },
        h('a', {
          className: 'dcr-source-link dcr-external-link', href: provider.site + (isZh(localeId) ? '/zh/' : '/'),
          target: '_blank', rel: 'noopener noreferrer', title: sourceTitle, 'aria-description': sourceTitle,
        }, h('span', { className: 'dcr-freshness' }, freshness)),
        h('div', { className: 'dcr-foot-tools' },
          h(NoticePermissionControl, { t, provider, permission: noticePermission, onPermission: setNoticePermission }),
          h('button', {
            type: 'button', className: 'dcr-refresh-action',
            onClick: busy || wait > 0 ? undefined : refresh,
            'aria-disabled': busy || wait > 0, title: cooldown || refreshTitle,
            'aria-label': cooldown || refreshLabel, 'aria-busy': busy,
          }, h(IconRefresh, { size: 17 })),
        ),
      )) : null;

      return h(React.Fragment, null,
        h(Styles, null),
        h('span', { ref: slotRef, hidden: true }),
        statusRow ? createPortal(trigger, statusRow) : trigger,
        // Portal outside the transformed composer for viewport-relative positioning.
        menu ? createPortal(menu, document.body) : null,
      );
    }

    const name = NS;

    const inject = ['slots', 'locale'];

    // Empty conversations expose the hero slot instead of composer.dock.
    // Mount in the same seat's dock so the tracker stays below the input in
    // either phase. The two host slots are mutually exclusive.
    function HeroResetDock(props) {
      const anchor = useRef(null);
      const [dock, setDock] = useState(null);
      useLayoutEffect(() => {
        const seat = anchor.current?.closest('[data-composer-seat]');
        if (!seat) return;
        const sync = () => setDock(seat.querySelector('[data-composer-dock]'));
        sync();
        const observer = new MutationObserver(sync);
        observer.observe(seat, { childList: true, subtree: true });
        return () => observer.disconnect();
      }, []);
      return h(React.Fragment, null, h('span', { ref: anchor, hidden: true }),
        dock ? createPortal(h(ResetRadarDock, props), dock) : null);
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'codex-reset: dictionaries');
      const t = ctx.locale.bind(NS);

      const register = (name, Component) => ctx.slots.inject(name, () =>
        ctx.slots.register({
          name,
          id: 'codex-reset-status',
          order: -100,
          label: () => t('title'),
          locale: NS,
          inject: () => ({ t, locale: ctx.locale }),
        }, Component),
      );
      register('conversation.composer.dock', ResetRadarDock);
      register('conversation.hero.options', HeroResetDock);
    }

    return { name, inject, apply };
  },
});
