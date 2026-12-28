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
      'refresh': '刷新 {provider} 重置状态',
      'close': '关闭',
      'statusOf': '{provider} 重置追踪状态',
      'switchProvider': '切换追踪平台',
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
      'justNow': '刚刚',
      'minAgo': '{n} 分钟前',
      'hourAgo': '{n} 小时前',
      'dayAgo': '{n} 天前',
      'noSchedule': '暂无排期',
      'scheduleUnknown': '排期时间未知',
      'errorTitle': '加载失败',
      'errorStale': '更新失败',
      'retry': '重试',
      'typeGlobal': '全体重置',
      'typeBanked': '重置卡',
      'typeGlobalBanked': '全体重置 + 重置卡',
      'typeUnknown': '类型未知',
      'noTime': '时间未知',
      'latestGlobalLabel': '最近全体重置',
      'latestBankedLabel': '最近重置卡',
      'noResetSummary': '暂无重置记录',
      'todayQuestion': '今天重置了吗？',
      'todayYes': '是',
      'todayNo': '否',
      'upcomingQuestion': '接下来会重置吗？',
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
      'compactGlobal': '全体',
      'compactBanked': '重置卡',
      'compactRecent': '最近重置',
      'compactForecast': '预计重置',
      'expectedShort': '预计',
      'compactUnknown': '状态待确认',
      'compactUpdated': '{time} 更新',
      'sourcePost': '来源公告',
      'notifyAsk': '开启 {provider} 重置通知',
      'notifyOn': '关闭 {provider} 重置通知',
      'notifyBlocked': '系统通知已被阻止',
    };

    const en = {
      'title': 'Reset Radar',
      'refresh': 'Refresh {provider} reset status',
      'close': 'Close',
      'statusOf': '{provider} reset status',
      'switchProvider': 'Choose a service',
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
      'justNow': 'just now',
      'minAgo': '{n} min ago',
      'hourAgo': '{n} h ago',
      'dayAgo': '{n} d ago',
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
      'upcomingQuestion': 'Is a reset expected?',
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
      'sourcePost': 'Source announcement',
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

    function fmtRel(iso, t, now) {
      const at = Date.parse(iso);
      if (Number.isNaN(at)) return '-';
      const seconds = Math.max(0, Math.round((now - at) / 1000));
      if (seconds < 45) return t('justNow');
      const minutes = Math.round(seconds / 60);
      if (minutes < 60) return t('minAgo', { n: minutes });
      const hours = Math.round(minutes / 60);
      if (hours < 24) return t('hourAgo', { n: hours });
      return t('dayAgo', { n: Math.round(hours / 24) });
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
      if (model && model !== 'unknown' && model !== 'all_models' && target && target !== 'unknown') {
        if (model !== target) return false;
        if (model === 'named' && Array.isArray(pending.modelIds) &&
            pending.modelIds.some(id => !Array.isArray(done.modelIds) || !done.modelIds.includes(id))) return false;
      }
      for (const field of ['plans', 'windows']) {
        const actual = done?.[field];
        const expected = pending?.[field];
        if (!Array.isArray(actual) || !Array.isArray(expected) || !actual.length ||
            actual.includes('all') || actual.includes('unknown')) continue;
        if (expected.some(value => value !== 'unknown' && !actual.includes(value))) return false;
      }
      return true;
    }

    // Report the public page's live-schedule headline: confidence + Yes.
    // This presentation never changes the schedule into a completion record.
    // Suppressing a forecast is per type: completing only banked today keeps a
    // pending global forecast visible, and a joint schedule needs both kinds
    // completed before a completion conclusion replaces it.
    function reportedVerdict(data, now) {
      const coverage = todayCompletionCoverage(data, now);
      const daily = {
        questionKey: 'todayQuestion',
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
        const events = todayCompletionEvents(data, now).filter(({ record }) => coversScope(record.scope, next.scope));
        const covered = ['global', 'banked'].every(kind => !needed[kind] ||
          events.some(event => resetTypeCoverage(event.type)[kind]));
        if (covered) return daily;
      }
      const window = next.scheduleWindow;
      const target = (window && (window.endAt || window.startAt)) || next.effectiveAt;
      const targetAt = Date.parse(target || '');
      const currentAt = Number.isFinite(now) ? now : Date.parse(data.currentTime || '');
      if (!Number.isFinite(targetAt) || !Number.isFinite(currentAt) || targetAt < currentAt) return daily;
      const confidence = next.confidence;
      const percent = typeof confidence === 'number' && Number.isFinite(confidence) &&
        confidence >= 0 && confidence <= 1 ? Math.round(confidence * 100) : null;
      const zone = resolveSummaryTimeZone(data.timeZone);
      const startsAt = (window && window.startAt) || next.effectiveAt;
      const startAt = Date.parse(startsAt || '');
      const coversToday = (Number.isFinite(startAt) && startAt <= currentAt && currentAt < targetAt) ||
        dateKeyAt(startsAt, zone) === dateKeyAt(currentAt, zone) ||
        dateKeyAt(targetAt, zone) === dateKeyAt(currentAt, zone);
      return {
        questionKey: 'upcomingQuestion',
        answerKey: percent !== null || (coversToday && next.scheduleBasis !== 'contextual_inference')
          ? 'todayYes' : 'todayNo',
        percent,
        scheduled: true,
        type: type === null ? 'unknown' : type,
        completed: coverage,
      };
    }

    function recentResetEntries(data) {
      const seen = new Set();
      return [
        { record: data?.latestGlobal, labelKey: 'latestGlobalLabel' },
        { record: data?.latestBanked, labelKey: 'latestBankedLabel' },
      ].filter(({ record }) => {
        if (!record || (record.kind && record.kind !== 'reset_completed')) return false;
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

    function fmtPostTime(iso, localeId) {
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return '';
      try {
        return new Intl.DateTimeFormat(intlLocaleOf(localeId), {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(date);
      } catch {
        return '';
      }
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
        Number.isFinite(body?.retryAfter) ? body.retryAfter : 0,
      );
      return delay || INTERACTIVE_REFRESH_MS / 1000;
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
      const typeLabel = scope && events[0].type === 'global' ? scope : resetNoticeTypeLabel(events, dictionary);
      const title = dictionary.notifyResetTyped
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
          const fresh = current.filter((event) => !seen.has(event.key) && !seen.has(event.legacyKey));
          // Migrate the old post ID to the stable signal ID on first encounter.
          // A later distinct signal can legitimately reuse that source post.
          for (const event of current) {
            seen.delete(event.legacyKey);
            seen.add(event.key);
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
            // Store both choices before a future reload sees the new grant.
            for (const feed of Object.values(feeds)) feed.notices.set(feed.notices === choice);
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

    function createFeed(provider) {
      const statusStore = createStore({ phase: 'loading', entry: null, error: null, lang: null, retryAt: 0 });
      const relatedSchedulesStore = createStore([]);
      const notices = createNoticePreference(provider);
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
          const retryAt = Math.max(rateLimitUntil(fresh.rate), statusStore.getSnapshot().retryAt);
          statusStore.set({
            phase: 'ready', entry: { ...fresh, lang: requestedLang }, error: null, lang: requestedLang, retryAt,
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

      return { statusStore, relatedSchedulesStore, ensureStatus, retainStatusPolling, notices };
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

    function IconLink({ size }) {
      const s = size || 11;
      return h(
        'svg',
        { viewBox: '0 0 24 24', width: s, height: s, ...strokeProps },
        h('path', { d: 'M14 5h5v5' }),
        h('path', { d: 'M19 5l-8 8' }),
        h('path', { d: 'M18.5 14v3.6A1.4 1.4 0 0 1 17.1 19H6.4A1.4 1.4 0 0 1 5 17.6V6.9A1.4 1.4 0 0 1 6.4 5.5H10' }),
      );
    }

    function IconClose({ size }) {
      const s = size || 13;
      return h(
        'svg',
        { viewBox: '0 0 24 24', width: s, height: s, ...strokeProps },
        h('path', { d: 'M6 6l12 12M18 6L6 18' }),
      );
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
/* Keep the dock in the same line box as the host's ContextMeter. Its width
   is independent of data, and it gives up space before the other readings. */
.dcr-dock,.dcr-card{
  --dcr-fg:var(--dsw-alias-label-primary);
  --dcr-muted:var(--dsw-alias-label-secondary);
  --dcr-rule:var(--dsw-alias-border-l1);
  --dcr-hover:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2));
  --dcr-accent:color-mix(in srgb,var(--dsw-alias-state-business-primary) 84%,var(--dcr-fg));
  --dcr-probability:#6d28d9;
  --dcr-good:#087558;
  --dcr-warn:#a55407;
  --dcr-tab-bg:var(--dsw-alias-bg-layer-1);
}
body[data-ds-dark-theme] :is(.dcr-dock,.dcr-card){
  --dcr-probability:#c4b5fd;
  --dcr-good:#68d7b1;
  --dcr-warn:#efbd64;
  --dcr-tab-bg:color-mix(in srgb,var(--dcr-fg) 12%,var(--dsw-alias-bg-layer-1));
}
.dcr-dock{
  position:relative;display:inline-flex;align-items:center;align-self:center;
  flex:0 3 auto;width:248px;min-width:min(112px,100%);max-width:100%;
  container:dcr-dock / inline-size;color:var(--dcr-muted);font:inherit;
}
.dcr-lanes{
  display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);align-items:center;gap:6px;
  width:100%;min-width:0;font-size:12px;line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px));
}
.dcr-dock-button{
  box-sizing:border-box;position:relative;display:inline-flex;align-items:center;justify-content:center;
  min-width:0;min-height:22px;padding:1px 4px;gap:4px;border:0;border-radius:var(--dsw-radius-sm,6px);
  white-space:nowrap;background:transparent;color:inherit;font:inherit;font-weight:500;
  font-variant-numeric:tabular-nums;cursor:pointer;transition:background .14s ease,color .14s ease;
}
.dcr-dock-button + .dcr-dock-button::before{
  content:"";position:absolute;inset-inline-start:-3.5px;width:1px;height:12px;
  background:var(--dsw-alias-separator-primary,var(--dcr-rule));pointer-events:none;
}
.dcr-dock-button:hover,.dcr-dock-button[aria-expanded=true]{background:var(--dcr-hover);color:var(--dcr-fg)}
.dcr-dock-label,.dcr-dock-short,.dcr-dock-initial{line-height:inherit}
.dcr-dock-short,.dcr-dock-initial,.dcr-mini-state{display:none}
.dcr-dock-glyph,.dcr-mini-state{align-items:center;justify-content:center;flex:none}
.dcr-dock-glyph{display:inline-flex}
.dcr-dock-glyph .is-global_and_banked{gap:0}
.dcr-dock-glyph .is-global_and_banked svg{width:12px;height:12px}
.dcr-chip-state{min-width:0;overflow:hidden;text-overflow:ellipsis;font-weight:400}
.dcr-chip-probability,.dcr-forecast-probability,.dcr-tab-signal[data-signal=forecast]{color:var(--dcr-probability);font-weight:600}
.dcr-dock-button[data-signal=confirmed] :is(.dcr-chip-state,.dcr-mini-state),.dcr-tab-signal[data-signal=confirmed]{color:var(--dcr-good);font-weight:600}
.dcr-dock-button[data-signal=error] :is(.dcr-chip-state,.dcr-mini-state),.dcr-tab-signal[data-signal=error]{color:var(--dcr-warn)}
.dcr-dock-button:is([data-signal=loading],[data-signal=unknown]) .dcr-chip-state{display:none}
.dcr-dock-button:is([data-signal=loading],[data-signal=unknown]) .dcr-mini-state{display:inline-flex}
/* The theme animates a non-interactive copy of the outgoing composer. */
[data-dsh-claude-send-ghost] .dcr-dock{visibility:hidden}
.dcr-status-row{min-width:min(104px,100%);font-family:var(--dsw-font-family);color:var(--dcr-fg)}
.dcr-status-button{opacity:var(--dsh-claude-footer-ink-opacity,.86)}
.dcr-status-button:is(:hover,[aria-expanded=true],:focus-visible){opacity:var(--dsh-claude-footer-ink-hover-opacity,1)}
@media(max-width:900px){.dcr-status-row{width:192px}}
@media(max-width:640px){.dcr-dock{width:174px}.dcr-status-row{width:140px}}
@media(max-width:420px){.dcr-dock{width:128px}}
@container dcr-dock (max-width:243px){
  .dcr-dock-button{padding-inline:2px;gap:3px}
  .dcr-dock-glyph,.dcr-chip-state{display:none}
  .dcr-dock-button:not([data-signal=forecast]) .dcr-mini-state{display:inline-flex}
}
@container dcr-dock (max-width:207px){
  .dcr-dock-button{font-size:11px;gap:2px}
}
@container dcr-dock (max-width:189px){
  .dcr-lanes{grid-template-columns:repeat(2,minmax(0,1fr))}
  .dcr-dock-button[data-provider=antigravity] .dcr-dock-label{display:none}
  .dcr-dock-button[data-provider=antigravity] .dcr-dock-short{display:inline}
}
@container dcr-dock (max-width:166px){
  .dcr-dock-label{display:none}
  .dcr-dock-short{display:inline}
  .dcr-dock-button{font-size:11px;gap:2px}
}
@container dcr-dock (max-width:124px){
  .dcr-lanes{gap:4px}
  .dcr-dock-button{font-size:10.5px;gap:1px;padding-inline:0;letter-spacing:-.1px}
  .dcr-dock-button + .dcr-dock-button::before{inset-inline-start:-2.5px}
}
@container dcr-dock (max-width:110px){
  .dcr-dock-button{font-size:10px}
}
@container dcr-dock (max-width:103px){
  .dcr-chip-probability{display:none}
  .dcr-dock-button[data-signal=forecast] .dcr-mini-state{display:inline-flex;color:var(--dcr-probability)}
  .dcr-dock-button{padding-inline:1px;gap:2px}
}
@container dcr-dock (max-width:84px){
  .dcr-dock-button[data-provider] .dcr-dock-short{display:none}
  .dcr-dock-initial{display:inline}
}
.dcr-card{
  position:fixed;z-index:2147483000;box-sizing:border-box;display:flex;flex-direction:column;
  width:min(360px,calc(100vw - 16px));height:456px;max-height:calc(100dvh - 16px);
  padding:14px 16px 10px;overflow:hidden;border:0;border-radius:var(--dsw-radius-lg,14px);
  background:var(--dsw-specific-menu,var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-layer-1)));
  backdrop-filter:var(--dsw-menu-backdrop-filter,blur(14px));color:var(--dcr-fg);
  --dsw-elevation-stroke-color:var(--dcr-rule);
  box-shadow:var(--dsw-elevation-prominent,0 8px 28px rgba(9,12,24,.18));
  font:inherit;text-align:left;animation:dcr-in .16s cubic-bezier(.23,1,.32,1) both;
}
@keyframes dcr-in{from{opacity:0}to{opacity:1}}
.dcr-head{flex:none;display:flex;align-items:center;gap:10px;min-width:0;margin:0 -4px 4px 0}
.dcr-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch;flex:1;gap:2px;min-width:0;padding:3px;border-radius:10px;background:color-mix(in srgb,var(--dcr-fg) 6%,var(--dsw-alias-bg-layer-1))}
.dcr-tab{
  position:relative;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:0;
  min-height:31px;border:1px solid transparent;border-radius:7px;padding:0 4px;background:transparent;
  color:var(--dcr-muted);font:inherit;font-size:13px;line-height:1.3;font-weight:550;cursor:pointer;
  transition:background .14s ease,color .14s ease,box-shadow .14s ease;
}
.dcr-tab:hover{color:var(--dcr-fg)}
.dcr-tab[aria-selected=true]{background:var(--dcr-tab-bg);border-color:color-mix(in srgb,var(--dcr-rule) 60%,transparent);color:var(--dcr-fg);box-shadow:0 1px 3px rgba(0,0,0,.08);font-weight:650}
.dcr-tab[aria-selected=true]>svg{color:var(--dcr-accent)}
.dcr-tab[data-provider=antigravity][aria-selected=true]>svg{color:var(--dcr-good)}
.dcr-tab-signal{display:inline-flex;align-items:center;justify-content:center;flex:none}
.dcr-tab-signal svg{stroke-width:2}
.dcr-content:not([hidden]){display:flex;flex:1;flex-direction:column;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
.dcr-content[hidden]{display:none}
.dcr-content>*{flex:none}
.dcr-dock-button:focus-visible,.dcr-card :is(a,button,[role=tabpanel]):focus-visible{outline:2px solid var(--dcr-accent);outline-offset:1px}
.dcr-card :is(button,a):focus-visible{z-index:1;outline-offset:-2px}
.dcr-card [role=tabpanel]:focus-visible{outline-offset:-2px;border-radius:4px}
.dcr-card .dcr-external-link:focus-visible{text-decoration:underline}
.dcr-card :is(.dcr-panel-icon-button,.dcr-notify-toggle,.dcr-refresh-action,.dcr-source-link,.dcr-post-language,.dcr-post-toggle,.dcr-btn){
  display:inline-flex;flex:none;align-items:center;justify-content:center;gap:3px;
  box-sizing:border-box;height:32px;min-width:32px;padding:0;border:0;border-radius:7px;
  background:transparent;color:var(--dcr-muted);font:inherit;font-size:12px;font-weight:500;line-height:1.4;
  text-decoration:none;cursor:pointer;transition:background .14s ease,color .14s ease;
}
.dcr-card :is(.dcr-post-language,.dcr-post-toggle,.dcr-btn){color:var(--dcr-accent);padding:0 6px;height:28px}
.dcr-card .dcr-btn{padding:0 10px;background:var(--dsw-alias-bg-layer-1);box-shadow:inset 0 0 0 1px var(--dcr-rule)}
.dcr-card :is(.dcr-panel-icon-button,.dcr-notify-toggle,.dcr-refresh-action,.dcr-source-link,.dcr-post-language,.dcr-post-toggle,.dcr-btn):hover:not(:disabled){background:var(--dcr-hover);color:var(--dcr-fg)}
.dcr-card button:disabled{cursor:default}
.dcr-card .dcr-refresh-action:disabled{opacity:.58}
.dcr-card .dcr-notify-toggle.is-on{color:var(--dcr-accent)}
.dcr-spin{animation:dcr-rot .8s linear infinite}
@keyframes dcr-rot{to{transform:rotate(360deg)}}
.dcr-status-line{box-sizing:border-box;width:100%;min-width:0;margin:0;padding:12px 2px 14px;color:var(--dcr-fg);line-height:1.4;text-align:left}
.dcr-forecast{min-width:0}
.dcr-reset-heading{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;min-height:42px;margin:0;color:var(--dcr-fg);font-size:15px;font-weight:600}
.dcr-reset-copy{display:grid;gap:3px;min-width:0;overflow-wrap:anywhere}
.dcr-reset-completion{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 6px;color:var(--dcr-muted);font-size:13px;font-weight:500}
.dcr-completion-time{font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap}
.dcr-completion-time::before{content:"·";margin-inline-end:6px}
.dcr-reset-state{color:var(--dcr-fg);font-size:32px;font-weight:700;line-height:1.15;letter-spacing:-.02em}
.dcr-reset-state[data-reset-state=todayYes]{color:var(--dcr-good)}
.dcr-reset-state[data-reset-state=todayUnknown]{color:var(--dcr-muted)}
.dcr-reset-outlook{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 6px;margin-top:4px;color:var(--dcr-muted);font-size:13px;line-height:1.5;overflow-wrap:anywhere}
.dcr-forecast-time,.dcr-forecast-probability{font-variant-numeric:tabular-nums}
.dcr-scope-mark,.dcr-scope-mark>span{display:inline-flex;align-items:center;justify-content:center;flex:none;gap:2px}
.dcr-scope-mark.is-global,.dcr-scope-mark .is-global{color:var(--dcr-accent)}
.dcr-scope-mark.is-banked,.dcr-scope-mark .is-banked{color:var(--dcr-warn)}
.dcr-scope-mark.is-unknown{color:var(--dcr-muted)}
.dcr-source-post{min-width:0;margin:0;padding:10px 2px 12px;border-top:1px solid var(--dcr-rule)}
.dcr-avatar-wrap{display:grid;place-items:center;flex:none;position:relative;width:20px;height:20px;border-radius:50%;background:var(--dcr-hover);font-size:11px;color:var(--dcr-muted)}
.dcr-author-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:11em}
.dcr-post-avatar[hidden]{display:none}
.dcr-post-avatar{display:block;position:absolute;inset:0;flex:none;width:20px;height:20px;border-radius:50%;object-fit:cover}
.dcr-post-toolbar{display:flex;align-items:center;justify-content:space-between;gap:4px;min-width:0}
.dcr-post-byline{display:flex;align-items:center;flex-wrap:wrap;gap:2px 8px;min-width:0}
.dcr-post-language{margin-inline-end:0}
.dcr-post-time{display:block;color:var(--dcr-muted);font-size:12px;line-height:18px;font-variant-numeric:tabular-nums}
.dcr-post-author.dcr-external-link{display:inline-flex;align-items:center;gap:6px;min-height:24px;color:var(--dcr-fg);font-size:13px;font-weight:600;line-height:1.4;text-decoration:none;text-underline-offset:3px;overflow-wrap:anywhere}
.dcr-post-author.dcr-external-link:hover{text-decoration:underline}
.dcr-post-text{margin:6px 0 0;color:var(--dcr-fg);font-size:14px;font-weight:400;line-height:21px;white-space:pre-line;overflow-wrap:anywhere}
.dcr-post-text[data-folded=true]{display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
.dcr-post-toggle{margin:2px 0 -4px -4px}
.dcr-recent{margin-top:auto;padding:10px 2px 6px;border-top:1px solid var(--dcr-rule)}
.dcr-recent-title{margin:0 0 4px;color:var(--dcr-muted);font-size:12px;font-weight:500;line-height:18px}
.dcr-summary-latest{display:flex;align-items:center;gap:8px;min-height:29px;min-width:0}
.dcr-recent-kind{flex:1;min-width:0;font-size:13px;color:var(--dcr-fg);overflow-wrap:anywhere}
.dcr-summary-value{color:var(--dcr-fg);font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap}
.dcr-summary-subvalue{color:var(--dcr-muted);font-size:12px;min-width:50px;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.dcr-foot{flex:none;display:flex;align-items:center;justify-content:space-between;gap:4px;min-width:0;margin:0 -2px;padding-top:7px;border-top:1px solid var(--dcr-rule)}
.dcr-freshness{margin:0 0 0 4px;color:var(--dcr-muted);font-size:12px;line-height:1.4;font-variant-numeric:tabular-nums}
.dcr-foot-tools{display:inline-flex;align-items:center;justify-content:flex-end;gap:2px}
.dcr-foot-tools .dcr-source-link{padding:0 6px}
.dcr-error{display:flex;align-items:flex-start;gap:8px;padding:10px;margin:10px 0 4px;border-radius:8px;background:color-mix(in srgb,var(--dcr-warn) 7%,var(--dsw-alias-bg-layer-1))}
.dcr-error:only-child{margin:auto 0}
.dcr-empty{display:flex;flex:1;align-items:center;justify-content:center;gap:6px;border-top:1px solid var(--dcr-rule);min-height:68px;color:var(--dcr-muted);font-size:13px}
.dcr-error-icon{flex:none;color:var(--dcr-warn)}
.dcr-error-main{flex:1;min-width:0}
.dcr-error-title{color:var(--dcr-fg);font-size:13px;font-weight:550;line-height:1.4}
.dcr-error-text{margin-top:3px;color:var(--dcr-muted);font-size:12px;line-height:1.5;overflow-wrap:anywhere}
.dcr-loading{display:grid;gap:12px;padding:20px 2px;color:var(--dcr-muted);font-size:13px}
.dcr-loading div{height:12px;border-radius:4px;background:var(--dsw-alias-bg-layer-2)}
.dcr-loading div:first-of-type{width:55%;height:24px;margin:8px 0 12px}
.dcr-loading div:last-of-type{width:75%}
@media(max-width:360px){
  .dcr-card{padding:12px 12px 8px}
  .dcr-post-text[data-folded=true]{-webkit-line-clamp:4}
  .dcr-tabs{gap:0}
  .dcr-tab{gap:4px;font-size:12px}
  .dcr-summary-latest{gap:6px}
  .dcr-summary-subvalue{min-width:42px}
}
@media(max-width:310px){
  .dcr-completion-time::before{content:none}
  .dcr-tab>svg,.dcr-tab-signal{display:none}
  .dcr-summary-latest{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:0 8px;min-height:38px}
  .dcr-summary-latest>.dcr-scope-mark,.dcr-recent-kind{grid-row:span 2}
  .dcr-summary-value,.dcr-summary-subvalue{grid-column:3;text-align:end}
}
@media(pointer:coarse){
  .dcr-dock-button{min-height:36px}
  .dcr-status-line{padding-block:8px 10px}
  .dcr-post-text[data-folded=true]{-webkit-line-clamp:4}
  .dcr-tab{min-height:40px}
  .dcr-card :is(.dcr-panel-icon-button,.dcr-notify-toggle,.dcr-refresh-action,.dcr-source-link,.dcr-post-language,.dcr-post-toggle,.dcr-btn){min-width:40px;min-height:40px}
}
@media(prefers-reduced-motion:reduce){
  .dcr-dock-button,.dcr-card :is(button,a){transition:none}
  .dcr-spin,.dcr-card{animation:none}
}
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

    function scheduleDetail(next, localeId, now, t) {
      const window = next?.scheduleWindow;
      const deadline = next?.scheduleConstraint === 'deadline';
      const target = (deadline && window?.endAt) || window?.startAt || window?.endAt || next?.effectiveAt;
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

    function LatestResetItem({ record, labelKey, at, t, localeId, now }) {
      const type = resetTypeOf(record) || 'unknown';
      const posted = at && resetCompletionTime(record)?.field === 'announcedAt';
      const title = [t(labelKey), resetScopeLabel(record, t), scopeDetails(record, t),
        posted ? t('posted') : '', at ? fmtAbsExact(at, localeId) : t('noTime')].filter(Boolean).join(' · ');
      return h('div', { key: labelKey, className: 'dcr-summary-latest', title, 'aria-label': title },
        ScopeMark({ type, t, size: 15 }),
        h('span', { className: 'dcr-recent-kind' }, eventLabel(record, t)),
        at ? h('time', { className: 'dcr-summary-value', dateTime: at, title },
          (posted ? t('posted') + ' ' : '') + fmtAbsCompact(at, localeId))
          : h('span', { className: 'dcr-summary-value' }, t('noTime')),
        at ? h('span', { className: 'dcr-summary-subvalue' }, fmtRel(at, t, now)) : null,
      );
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
      const unknown = answerKey === 'todayUnknown';
      const answerLabel = t('todayQuestion') + ' ' + t(answerKey);
      const completedTypeKeys = answerKey === 'todayYes' ? completedTypeLabelKeys(verdict.completed) : [];
      const completedTypes = completedTypeKeys.map((key) => t(key));
      const events = completedTypeKeys.length === 1 ? todayCompletionEvents(data, now) : [];
      const event = events.length === 1 ? events[0] : null;
      if (event && scopeDetails(event.record, t)) {
        completedTypes[0] = eventLabel(event.record, t);
      }
      // A single time describes one confirmed event, not a sum of separate resets.
      const completionAt = event && resetTypeLabelKey(event.type) === completedTypeKeys[0] &&
        event.time.field !== 'announcedAt' ? event.time.value : null;
      const next = data && data.nextScheduled;
      const window = next && next.scheduleWindow;
      const { deadline, at: nextAt, text: nextText } = scheduleDetail(next, localeId, now, t);
      const probability = verdict.percent === null ? '' : (verdict.percent === 100 ? '' : '≥') + verdict.percent + '%';
      const expiresAt = Date.parse(window && (window.endAt || window.startAt) || next && next.effectiveAt || '');
      const currentAt = Number.isFinite(now) ? now : Date.parse(data && data.currentTime || '');
      const hasUpcoming = next && next.kind === 'reset_scheduled' && (!next.scheduleState || next.scheduleState === 'pending') &&
        (!Number.isFinite(expiresAt) || expiresAt >= currentAt);
      const accessible = [answerLabel,
        ...completedTypes,
        ...(verdict.scheduled ? [t(verdict.questionKey), probability, t(verdict.answerKey)] : []),
        hasUpcoming ? [t('nextScheduleLabel'), resetScopeLabel(next, t), scopeDetails(next, t),
          deadline ? t('byTime') : '', nextText].filter(Boolean).join(' · ') : t('noSchedule'),
      ].filter(Boolean).join(' · ');
      return h('section', { className: 'dcr-status-line', 'aria-label': accessible },
        h('div', { className: 'dcr-forecast' },
          h('h3', { className: 'dcr-reset-heading', 'aria-label': unknown ? answerLabel : undefined },
            h('span', { className: 'dcr-reset-copy' },
              h('span', null, t('todayQuestion')),
              completedTypes.length ? h('span', { className: 'dcr-reset-completion' },
                h('span', null, completedTypes.join(' · ')),
                completionAt ? h('time', { className: 'dcr-completion-time', dateTime: completionAt }, fmtClock(completionAt, localeId)) : null,
              ) : null,
            ),
            h('strong', { className: 'dcr-reset-state', 'data-reset-state': answerKey, title: unknown ? t(answerKey) : undefined },
              unknown ? '—' : t(answerKey)),
          ),
          h('div', { className: 'dcr-reset-outlook' },
            hasUpcoming ? [
              h('span', { key: 'scope', title: resetScopeLabel(next, t) },
                eventLabel(next, t) + ' · ' + t(deadline ? 'byTime' : 'expectedShort')),
              nextAt ? h('time', { key: 'time', className: 'dcr-forecast-time', dateTime: nextAt, title: fmtScheduleAbs(nextAt, localeId, next.schedulePrecision) }, nextText)
                : h('span', { key: 'time' }, nextText),
              probability ? h('span', { key: 'probability', className: 'dcr-forecast-probability' }, '· ' + probability) : null,
            ] : h('span', null, t('noSchedule')),
          ),
        ),
      );
    }

    function ResetHistory({ data, t, localeId, now }) {
      const entries = recentResetEntries(data);
      if (!entries.length) return null;
      return h('section', { className: 'dcr-recent', 'aria-label': t('compactRecent') },
        h('h3', { className: 'dcr-recent-title' }, t('compactRecent')),
        ...entries.map((entry) => LatestResetItem({ ...entry, t, localeId, now })),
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

    function SourcePost({ data, relatedSchedules = [], localeId, t, preferredLanguage, onLanguageChange, provider = PROVIDERS.codex }) {
      const item = latestPost(data, relatedSchedules);
      if (!item) return null;
      const textParts = postTextParts(item.record, POST_TRANSLATION_LANG);
      const part = selectedPostPart(textParts, preferredLanguage || (isZh(localeId) ? POST_TRANSLATION_LANG : 'en'));
      if (!part) return null;
      const alternate = textParts.find((candidate) => candidate.lang !== part.lang);
      const postIso = item.postIso;
      const label = t('openPost', { author: item.name });
      const avatarUrl = item.isTibo ? TIBO_AVATAR_DATA_URI
        : typeof item.avatar === 'string' && /^\/news\/avatars\/[a-f\d]{16,64}\.webp$/i.test(item.avatar)
          ? provider.site + item.avatar : null;
      return h('article', { className: 'dcr-source-post', 'aria-label': item.name + ' · ' + t('sourcePost') },
        h('div', { className: 'dcr-post-toolbar' },
          h('div', { className: 'dcr-post-byline' },
            h('a', { className: 'dcr-post-author dcr-external-link', href: item.url, target: '_blank', rel: 'noopener noreferrer', title: label, 'aria-label': label },
              h('span', { className: 'dcr-avatar-wrap', 'aria-hidden': true },
                item.name.replace(/^@/, '').slice(0, 1).toUpperCase(),
                avatarUrl ? h('img', {
                  key: avatarUrl, className: 'dcr-post-avatar', src: avatarUrl, alt: '', width: 20, height: 20,
                  referrerPolicy: 'no-referrer', onError: (event) => { event.currentTarget.hidden = true; },
                }) : null),
              h('span', { className: 'dcr-author-name' }, item.name)),
            postIso ? h('time', { className: 'dcr-post-time', dateTime: postIso }, fmtPostTime(postIso, localeId)) : null,
          ),
          alternate ? h('button', {
            type: 'button', className: 'dcr-post-language', lang: alternate.lang,
            onClick: () => onLanguageChange?.(alternate.lang),
          }, alternate.lang === POST_TRANSLATION_LANG ? '中文' : 'English') : null,
        ),
        h(PostBody, { key: item.record.id + ':' + part.lang, part, t }),
      );
    }


    // Measure the rendered text, so translation length, font and viewport width
    // decide whether disclosure is necessary.
    function PostBody({ part, t }) {
      const paragraph = useRef(null);
      const [expanded, setExpanded] = useState(() => false);
      const [clipped, setClipped] = useState(() => false);
      useLayoutEffect(() => {
        const text = paragraph.current;
        if (!text || expanded) return undefined;
        const measure = () => setClipped(text.scrollHeight > text.clientHeight + 1);
        measure();
        if (typeof ResizeObserver !== 'function') return undefined;
        const observer = new ResizeObserver(measure);
        observer.observe(text);
        return () => observer.disconnect();
      }, [part.text, expanded]);
      return h(React.Fragment, null,
        h('p', {
          ref: paragraph,
          className: 'dcr-post-text',
          lang: part.lang,
          'data-folded': !expanded,
          'aria-live': 'polite',
        }, part.text),
        clipped ? h('button', {
          type: 'button',
          className: 'dcr-post-toggle',
          'aria-expanded': expanded,
          onClick: () => setExpanded(!expanded),
        }, t(expanded ? 'collapse' : 'expand'),
        h('svg', { viewBox: '0 0 16 16', width: 12, height: 12, ...strokeProps },
          h('path', { d: expanded ? 'M4 10l4-4 4 4' : 'M4 6l4 4 4-4' }))) : null,
      );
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
        h('div', { 'aria-hidden': true }), h('div', { 'aria-hidden': true }), h('div', { 'aria-hidden': true }),
      );
    }

    // Both entry points remain available. The last source is the first stop
    // for keyboard users, including after a remount or a page reload.
    const CHOICE_KEY = 'dsh-codex-reset-tracker.provider.v1';
    const providerList = [PROVIDERS.codex, PROVIDERS.antigravity];

    function readChoice() {
      try {
        const stored = window.localStorage.getItem(CHOICE_KEY);
        if (providerList.some(({ id }) => id === stored)) return stored;
      } catch {
        // Storage is optional for embedded or private browser sessions.
      }
      return 'codex';
    }

    const selectedSource = createStore(readChoice());

    function chooseSource(source) {
      if (source === selectedSource.getSnapshot()) return;
      selectedSource.set(source);
      try {
        window.localStorage.setItem(CHOICE_KEY, source);
      } catch {
        // Still shared across the composer instances on this page.
      }
    }

    function stepSource(event, current, onSelect) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      let target;
      switch (event.key) {
        case 'Home': target = providerList[0]; break;
        case 'End': target = providerList[providerList.length - 1]; break;
        case 'ArrowRight':
        case 'ArrowLeft': target = providerList.find(({ id }) => id !== current); break;
        default: return;
      }
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.parentElement.querySelector('[data-provider="' + target.id + '"]')?.focus({ preventScroll: true });
      onSelect(target.id);
    }

    // A stale snapshot may remain useful in the panel. Never present its
    // previous forecast or completion as a live signal in the composer.
    function dockSignal(status, t, now, localeId) {
      if (status.error || status.phase === 'error') return { kind: 'error', text: t('loadFailed'),
        detail: status.entry ? t('errorStale') + ' · ' + t('previousData') : t('errorTitle') };
      if (!status.entry) return { kind: 'loading', text: t('loading') };
      const verdict = reportedVerdict(status.entry.data, now);
      const confirmed = hasCompletion(verdict.completed);
      const next = status.entry.data.nextScheduled;
      const timing = verdict.scheduled ? scheduleDetail(next, localeId, now, t) : null;
      const when = timing ? (timing.deadline ? t('byTime') + ' ' : '') + timing.text : '';
      const completion = confirmed ? [t('confirmed'),
        ...todayCompletionEvents(status.entry.data, now).map(event => eventLabel(event.record, t))].join(' · ') : '';
      if (verdict.percent !== null && verdict.percent >= 80) {
        const text = (verdict.percent === 100 ? '' : '≥') + verdict.percent + '%';
        const forecast = [t('compactForecast'), resetScopeLabel(next, t), scopeDetails(next, t), when, text]
          .filter(Boolean).join(' · ');
        const detail = [forecast, completion].filter(Boolean).join(' / ');
        return { kind: 'forecast', text, detail, type: verdict.type };
      }
      if (confirmed) return { kind: 'confirmed', text: t('confirmed'), detail: completion };
      const until = next?.scheduleWindow?.endAt || next?.scheduleWindow?.startAt || next?.effectiveAt;
      const undated = next?.kind === 'reset_scheduled' && next.scheduleState === 'pending' && !Number.isFinite(Date.parse(until));
      if (verdict.scheduled || undated) {
        return { kind: 'scheduled', text: t('scheduled'),
          detail: [t('scheduled'), eventLabel(next, t), when || t('scheduleUnknown')].join(' · ') };
      }
      if (confirmed === null) return { kind: 'unknown', text: t('compactUnknown') };
      const latest = recentResetEntries(status.entry.data)[0];
      const recent = latest?.at && [t('compactRecent'), eventLabel(latest.record, t),
        resetCompletionTime(latest.record)?.field === 'announcedAt' ? t('posted') : '',
        fmtAbsCompact(latest.at, localeId)].filter(Boolean).join(' · ');
      return { kind: 'idle', text: t('noPlan'), detail: [t('noSchedule'), recent].filter(Boolean).join(' / ') };
    }

    function SignalIcon({ kind, size = 14 }) {
      if (kind === 'error') return h(IconAlert, { size });
      if (kind === 'loading') return h('span', null, '…');
      if (kind === 'unknown') return h('span', null, '?');
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, ...strokeProps },
        ...(kind === 'confirmed' ? [h('path', { d: 'M2.5 8.4 6 12 13.5 4.5' })]
          : kind === 'idle' ? [h('path', { d: 'M3.5 8h9' })]
            : [h('circle', { cx: 8, cy: 8, r: 6 }), h('path', { d: 'M8 4.7V8l2.2 1.6' })]),
      );
    }

    function ProviderGlyph({ id }) {
      return h('svg', { viewBox: '0 0 20 20', width: 16, height: 16, ...strokeProps },
        ...(id === 'codex'
          ? [h('rect', { x: 2, y: 3.25, width: 16, height: 13.5, rx: 3.5 }), h('path', { d: 'm5.75 7.5 2.5 2.5-2.5 2.5M11 12.5h3.25' })]
          : [h('path', { d: 'M2.3 16.5C7.8 16.5 6.8 3.2 10 3.2s2.2 13.3 7.7 13.3' }), h('path', { d: 'M8.6 13.6h2.8' })]),
      );
    }

    function ProviderTabs({ selected, signals, t, panelId }) {
      return h('div', { role: 'tablist', className: 'dcr-tabs', 'aria-label': t('switchProvider') },
        ...providerList.map(({ id, label }) => {
          const active = id === selected;
          const signal = signals[id];
          const notable = !active && ['confirmed', 'forecast', 'error'].includes(signal.kind);
          const summary = label + ' · ' + (signal.detail || signal.text);
          return h('button', {
            key: id, id: panelId + '-tab-' + id, type: 'button', role: 'tab',
            className: 'dcr-tab', 'data-provider': id,
            'aria-label': summary, title: summary, 'aria-selected': active,
            'aria-controls': panelId + '-panel-' + id, tabIndex: active ? 0 : -1,
            onClick: (event) => {
              chooseSource(id);
              event?.currentTarget?.focus({ preventScroll: true });
            },
            onKeyDown: (event) => stepSource(event, id, chooseSource),
          }, notable
            ? h('span', { className: 'dcr-tab-signal', 'data-signal': signal.kind, 'aria-hidden': true },
              h(SignalIcon, { kind: signal.kind, size: 16 }))
            : h(ProviderGlyph, { id }),
          label);
        }),
      );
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

    function DockButton({ provider, signal, active, open, statusRow, panelId, onOpen, t }) {
      const { id, label } = provider;
      const summary = t('statusOf', { provider: label }) + ' · ' + (signal.detail || signal.text);
      const forecast = signal.kind === 'forecast';
      return h('button', {
        type: 'button',
        className: statusRow ? 'dcr-dock-button dcr-status-button' : 'dcr-dock-button',
        'data-provider': id,
        'data-signal': signal.kind,
        'aria-label': summary,
        title: summary,
        'aria-haspopup': 'dialog',
        'aria-expanded': active && open,
        'aria-controls': open ? panelId : undefined,
        tabIndex: active ? 0 : -1,
        onClick: () => onOpen(id),
        onKeyDown: (event) => stepSource(event, id, chooseSource),
      },
      forecast ? h('span', { className: 'dcr-dock-glyph' }, ScopeMark({ type: signal.type, t, size: 14 })) : null,
      h('span', { className: 'dcr-dock-label' }, label),
      h('span', { className: 'dcr-dock-short', 'aria-hidden': true }, id === 'codex' ? 'Cdx' : 'Agy'),
      h('span', { className: 'dcr-dock-initial', 'aria-hidden': true }, label[0]),
      forecast ? [' ', h('span', { className: 'dcr-chip-probability', key: 'probability' }, signal.text)]
        : h('span', { className: 'dcr-chip-state', 'aria-hidden': true }, signal.text),
      h('span', { className: 'dcr-mini-state', 'aria-hidden': true }, h(SignalIcon, { kind: signal.kind })),
      );
    }

    function useDockTime(open, codexEntry, agyEntry) {
      const [now, setNow] = useState(() => Date.now());
      useEffect(() => {
        if (open) {
          setNow(Date.now());
          const clock = setInterval(() => setNow(Date.now()), 1000);
          return () => clearInterval(clock);
        }
        // A closed dock only needs a clock at local midnight and at each
        // forecast boundary. No background animation or per-second timer.
        let timer;
        const arm = () => {
          const at = Date.now();
          const midnight = new Date(at);
          midnight.setHours(24, 0, 0, 0);
          let next = midnight.getTime();
          for (const entry of [codexEntry, agyEntry]) {
            const record = entry?.data?.nextScheduled;
            const until = Date.parse(record?.scheduleWindow?.endAt || record?.scheduleWindow?.startAt || record?.effectiveAt || '');
            if (Number.isFinite(until) && until >= at) next = Math.min(next, until);
          }
          timer = setTimeout(() => { setNow(Date.now()); arm(); }, next - at + 50);
        };
        arm();
        return () => clearTimeout(timer);
      }, [open, codexEntry, agyEntry]);
      return open ? now : Date.now();
    }

    function ResetRadarDock(props) {
      const locale = props.locale;
      const t = useMemo(() => makeT(props.t || ((key) => key)), [props.t]);
      const subscribeLocale = useCallback((cb) => locale.subscribe(cb), [locale]);
      const getLocaleSnapshot = useCallback(() => locale.getSnapshot(), [locale]);
      useSyncExternalStore(subscribeLocale, getLocaleSnapshot);
      const localeId = localeIdOf(locale);
      const lang = siteLangOf(localeId);
      const selected = useSyncExternalStore(selectedSource.subscribe, selectedSource.getSnapshot);
      const provider = PROVIDERS[selected];
      const feed = feeds[selected];
      const statuses = {
        codex: useSyncExternalStore(feeds.codex.statusStore.subscribe, feeds.codex.statusStore.getSnapshot),
        antigravity: useSyncExternalStore(feeds.antigravity.statusStore.subscribe, feeds.antigravity.statusStore.getSnapshot),
      };
      const status = statuses[selected];
      const relatedSchedules = useSyncExternalStore(feed.relatedSchedulesStore.subscribe, feed.relatedSchedulesStore.getSnapshot);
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
      const [postLanguages, setPostLanguages] = useState({});
      useEffect(() => setPostLanguages({}), [localeId]);
      const slotRef = useRef(null);
      const statusRow = useClaudeStatusRow(slotRef);
      const triggerRef = useRef(null);
      const panelRef = useRef(null);
      const panelId = useRef('dcr-popover-' + Math.random().toString(36).slice(2)).current;
      const now = useDockTime(open, statuses.codex.entry, statuses.antigravity.entry);
      const signals = {
        codex: dockSignal(statuses.codex, t, now, localeId),
        antigravity: dockSignal(statuses.antigravity, t, now, localeId),
      };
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
        triggerRef.current?.querySelector('[data-provider="' + selected + '"]')?.focus({ preventScroll: true });
      }, [selected]);

      // Focus the active tab after the body portal is visible. Both triggers
      // share a stable anchor, including when the status line is right-aligned.
      const positioned = position !== null;
      useLayoutEffect(() => {
        if (!open || !positioned) return;
        const activePanel = panelRef.current?.querySelector('[role="tabpanel"]:not([hidden])');
        if (activePanel) activePanel.scrollTop = 0;
        panelRef.current?.querySelector('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
      }, [open, positioned, selected]);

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

      useLayoutEffect(() => {
        if (!open) {
          if (position) setPosition(null);
          return undefined;
        }
        const updatePosition = () => {
          const trigger = triggerRef.current;
          const panel = panelRef.current;
          if (!trigger || !panel) return;
          const visualViewport = window.visualViewport;
          const viewportLeft = visualViewport ? visualViewport.offsetLeft : 0;
          const viewportTop = visualViewport ? visualViewport.offsetTop : 0;
          const viewportWidth = visualViewport ? visualViewport.width : window.innerWidth;
          const viewportHeight = visualViewport ? visualViewport.height : window.innerHeight;
          const width = Math.max(1, Math.min(360, viewportWidth - (viewportWidth <= 420 ? 16 : 24)));
          const triggerRect = trigger.getBoundingClientRect();
          const minLeft = viewportLeft + 8;
          const maxLeft = Math.max(minLeft, viewportLeft + viewportWidth - width - 8);
          // Claude Style aligns its context panel and trigger on the right.
          const anchorLeft = statusRow ? triggerRect.right - width : triggerRect.left;
          const left = Math.max(minLeft, Math.min(anchorLeft, maxLeft));
          const inset = parseFloat(getComputedStyle(panel).getPropertyValue('--dsh-frame-overlay-top')) || 0;
          const minTop = viewportTop + Math.max(8, inset);
          const bottom = viewportTop + viewportHeight - 8;
          const roomAbove = triggerRect.top - minTop - 8;
          const roomBelow = bottom - triggerRect.bottom - 8;
          // Leave room for the header, actions and a scrollable section before
          // letting a short pane flip to the lower side of its trigger.
          const above = roomAbove >= 180 || roomAbove >= roomBelow;
          const available = above ? roomAbove : roomBelow;
          const compact = available < 180;
          const maxHeight = Math.max(1, Math.min(456, compact ? bottom - minTop : available));
          const panelHeight = Math.min(maxHeight, panel.offsetHeight || maxHeight);
          const maxTop = Math.max(minTop, bottom - panelHeight);
          const requestedTop = compact ? minTop : above ? triggerRect.top - panelHeight - 8 : triggerRect.bottom + 8;
          const top = Math.max(minTop, Math.min(requestedTop, maxTop));
          setPosition((previous) => {
            const next = { left, top, width, maxHeight };
            if (previous && Math.abs(previous.left - left) < 0.5 &&
              Math.abs(previous.top - top) < 0.5 && previous.width === width &&
              previous.maxHeight === maxHeight) return previous;
            return next;
          });
        };
        updatePosition();
        window.addEventListener('resize', updatePosition);
        window.addEventListener('scroll', updatePosition, true);
        const visualViewport = window.visualViewport;
        if (visualViewport) {
          visualViewport.addEventListener('resize', updatePosition);
          visualViewport.addEventListener('scroll', updatePosition);
        }
        const observer = typeof ResizeObserver === 'function'
          ? new ResizeObserver(updatePosition)
          : null;
        if (observer) {
          if (triggerRef.current) {
            observer.observe(triggerRef.current);
            // A responsive sidebar can move the composer after the viewport resize
            // event without changing the trigger's size.
            const seat = triggerRef.current.closest('[data-composer-seat]');
            if (seat) observer.observe(seat);
          }
          if (panelRef.current) observer.observe(panelRef.current);
        }
        return () => {
          window.removeEventListener('resize', updatePosition);
          window.removeEventListener('scroll', updatePosition, true);
          if (visualViewport) {
            visualViewport.removeEventListener('resize', updatePosition);
            visualViewport.removeEventListener('scroll', updatePosition);
          }
          if (observer) observer.disconnect();
        };
      }, [open, statusRow, position && position.width, position && position.maxHeight]);

      const panelStyle = position
        ? { left: position.left + 'px', top: position.top + 'px', width: position.width + 'px', maxHeight: position.maxHeight + 'px' }
        : { left: '0px', top: '0px', visibility: 'hidden' };

      const onOpen = (id) => {
        if (open && selected === id) {
          closeToTrigger();
          return;
        }
        chooseSource(id);
        setOpen(true);
      };
      const trigger = h('div', {
        ref: triggerRef,
        className: statusRow ? 'dcr-dock dcr-status-row' : 'dcr-dock',
        role: 'toolbar', 'aria-label': t('title'),
      }, h('div', { className: 'dcr-lanes' },
        ...providerList.map((item) => h(DockButton, {
          key: item.id, provider: item, signal: signals[item.id], active: selected === item.id,
          open, statusRow, panelId, onOpen, t,
        })),
      ));

      const details = open ? h(React.Fragment, null,
        status.phase === 'error' || (status.error && data)
          ? h(ErrorBox, { status, t, onRetry: busy ? null : refresh, now }) : null,
        busy && !data ? h(LoadingState, { t }) : null,
        data ? h(ResetSummary, { data, t, localeId, now }) : null,
        data ? h(SourcePost, {
          preferredLanguage: postLanguages[selected] || (isZh(localeId) ? POST_TRANSLATION_LANG : 'en'),
          onLanguageChange: (language) => setPostLanguages((values) => ({ ...values, [selected]: language })),
          data, relatedSchedules, localeId, t, provider,
        }) : null,
        data ? h(ResetHistory, { data, t, localeId, now }) : null,
        data && !data.latestGlobal && !data.latestBanked && !data.nextScheduled
          ? h('div', { className: 'dcr-empty' }, h(ResetGlyph, { size: 16 }), t('noResetSummary')) : null,
      ) : null;
      const source = t('dataSource') + ' · ' + provider.label;
      const footer = open ? h('footer', { className: 'dcr-foot' },
        h('p', { className: 'dcr-freshness', title: [
          t('localTimeZone', { zone: resolveSummaryTimeZone(data?.timeZone) || '-' }),
          fetchedAt ? t('fetchedAt', { time: fmtAbsExact(new Date(fetchedAt).toISOString(), localeId) }) : '',
        ].filter(Boolean).join(' · ') }, cooldown || (fetchedAt ? t('compactUpdated', { time: fmtClock(fetchedAt, localeId) }) : '')),
        h('div', { className: 'dcr-foot-tools' },
          h('a', {
            className: 'dcr-source-link dcr-external-link', href: provider.site + (isZh(localeId) ? '/zh/' : '/'),
            target: '_blank', rel: 'noopener noreferrer', title: source, 'aria-label': source,
          }, t('dataSource'), h(IconLink, { size: 14 })),
          h(NoticePermissionControl, {
            t, provider, permission: noticePermission, onPermission: setNoticePermission,
          }),
          h('button', {
            type: 'button', className: 'dcr-refresh-action', onClick: refresh,
            disabled: busy || wait > 0, title: cooldown || refreshTitle,
            'aria-label': cooldown || refreshLabel, 'aria-busy': busy,
          }, h(IconRefresh, { size: 17, className: busy ? 'dcr-spin' : '' })),
        ),
      ) : null;

      return h(React.Fragment, null,
        h(Styles, null),
        h('span', { ref: slotRef, hidden: true }),
        statusRow ? createPortal(trigger, statusRow) : trigger,
        // A docked composer contains fixed descendants. Portaling to body
        // leaves the panel in viewport coordinates, even under a theme.
        open ? createPortal(h('section', {
          ref: panelRef, id: panelId, className: 'dcr-card', role: 'dialog',
          'aria-label': t('title'), 'data-provider': selected, style: panelStyle,
        },
        h('header', { className: 'dcr-head' },
          h(ProviderTabs, { selected, signals, t, panelId }),
          h('button', {
            type: 'button', className: 'dcr-panel-icon-button', onClick: closeToTrigger,
            title: t('close'), 'aria-label': t('close'),
          }, h(IconClose, { size: 17 })),
        ),
        ...providerList.map(({ id }) => h('div', {
          key: id, id: panelId + '-panel-' + id, role: 'tabpanel',
          'aria-labelledby': panelId + '-tab-' + id,
          hidden: selected !== id, className: 'dcr-content',
          tabIndex: selected === id ? 0 : -1, 'aria-busy': selected === id && busy,
        }, selected === id ? details : null)),
        footer,
        ), document.body) : null,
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
