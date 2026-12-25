/* ============================================================
   أدوات مشتركة: نصوص عربية، تنسيقات، واتصال Google Apps Script
   ============================================================ */
(function () {
  'use strict';

  const CFG = Object.assign(
    { API_URL: '', REFRESH_MS: 10000, RESUME_TTL_MS: 24 * 60 * 60 * 1000 },
    window.APP_CONFIG || {}
  );
  const DATA = window.QUIZ_DATA || { tissues: [], parts: {}, locationConflictGroups: [] };

  const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  const SECTION_NUM = { 1: '١', 2: '٢', 3: '٣', 4: '٤' };

  function arDigits(value) {
    return String(value == null ? '' : value).replace(/\d/g, function (d) { return AR_DIGITS[Number(d)]; });
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeName(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, 40);
  }

  function getTissue(id) {
    for (let i = 0; i < DATA.tissues.length; i++) {
      if (DATA.tissues[i].id === id) return DATA.tissues[i];
    }
    return null;
  }

  function sectionLabel(n) {
    const num = Number(n);
    return SECTION_NUM[num] ? 'فئة ' + SECTION_NUM[num] : 'فئة ' + num;
  }

  function partBadge(part) {
    return 'جزء ' + arDigits(Number(part));
  }

  function partLabel(part) {
    const p = DATA.parts[String(part)];
    return p ? p.label : 'الجزء ' + part;
  }

  function partFullTitle(part) {
    const p = DATA.parts[String(part)];
    if (!p) return '';
    return p.label + ' · ' + p.title;
  }

  function initialOf(name) {
    const clean = String(name || '').trim();
    if (!clean) return '؟';
    return clean.charAt(0).toUpperCase();
  }

  function timeAgo(ts) {
    const t = Number(ts);
    if (!t) return '';
    const diff = Math.max(0, Date.now() - t);
    const sec = Math.floor(diff / 1000);
    if (sec < 45) return 'الآن';
    const min = Math.floor(sec / 60);
    if (min < 60) return 'قبل ' + arDigits(min) + ' د';
    const hrs = Math.floor(min / 60);
    if (hrs < 24) return 'قبل ' + arDigits(hrs) + ' س';
    const days = Math.floor(hrs / 24);
    if (days < 7) return 'قبل ' + arDigits(days) + ' يوم';
    try {
      return new Date(t).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
    } catch (e) {
      return new Date(t).toLocaleDateString();
    }
  }

  function formatFullDate(ts) {
    try {
      return new Date(ts).toLocaleString('ar-EG', {
        day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'
      });
    } catch (e) {
      return '';
    }
  }

  function formatDuration(totalSeconds) {
    let s = Math.max(0, Math.round(Number(totalSeconds) || 0));
    const h = Math.floor(s / 3600);
    s -= h * 3600;
    const m = Math.floor(s / 60);
    s -= m * 60;
    const pad = function (n) { return String(n).padStart(2, '0'); };
    return h > 0 ? h + ':' + pad(m) + ':' + pad(s) : pad(m) + ':' + pad(s);
  }

  function shuffle(input) {
    const arr = input.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  /* ---------------- API (Google Apps Script) ---------------- */

  function apiBase() {
    return String(CFG.API_URL || '').trim();
  }

  function apiConfigured() {
    return /^https?:\/\/\S+$/.test(apiBase());
  }

  function fetchWithTimeout(url, options, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, timeoutMs || 15000);
    const opts = Object.assign({}, options || {}, { signal: controller.signal });
    return fetch(url, opts).then(function (res) {
      clearTimeout(timer);
      return res;
    }, function (err) {
      clearTimeout(timer);
      throw err;
    });
  }

  function jsonpLeaderboard(base) {
    return new Promise(function (resolve, reject) {
      const cbName = '__histoJsonp_' + Math.random().toString(36).slice(2);
      const script = document.createElement('script');
      let settled = false;

      function cleanup(err, data) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        // أبقِ الدالة كـ no-op بدل حذفها، حتى لا يرمي السكربت المتأخر خطأ ReferenceError
        window[cbName] = function () {};
        if (script.parentNode) script.parentNode.removeChild(script);
        if (err) reject(err);
        else resolve(data);
      }

      const timer = setTimeout(function () { cleanup(new Error('JSONP_TIMEOUT')); }, 20000);

      window[cbName] = function (data) {
        if (!data || data.ok !== true || !Array.isArray(data.attempts)) {
          cleanup(new Error('BAD_RESPONSE'));
          return;
        }
        cleanup(null, data);
      };
      script.onerror = function () { cleanup(new Error('JSONP_ERROR')); };
      script.src = base + '?action=leaderboard&callback=' + cbName + '&t=' + Date.now();
      document.body.appendChild(script);
    });
  }

  function fetchLeaderboard() {
    const base = apiBase();
    if (!apiConfigured()) {
      const err = new Error('API_NOT_CONFIGURED');
      err.code = 'API_NOT_CONFIGURED';
      return Promise.reject(err);
    }
    return fetchWithTimeout(base + '?action=leaderboard&t=' + Date.now(), {
      method: 'GET',
      cache: 'no-store',
      redirect: 'follow'
    }, 25000).then(function (res) {
      if (!res.ok) throw new Error('HTTP_' + res.status);
      return res.json();
    }).then(function (data) {
      if (!data || data.ok !== true || !Array.isArray(data.attempts)) throw new Error('BAD_RESPONSE');
      return data.attempts;
    }).catch(function (err) {
      // احتياطي: JSONP (يتجنب أي مشاكل CORS في طلبات GET)
      if (err && err.code === 'API_NOT_CONFIGURED') throw err;
      return jsonpLeaderboard(base).then(function (data) { return data.attempts; });
    });
  }

  function submitAttempt(payload) {
    const base = apiBase();
    if (!apiConfigured()) {
      const err = new Error('API_NOT_CONFIGURED');
      err.code = 'API_NOT_CONFIGURED';
      return Promise.reject(err);
    }
    const body = Object.assign({ action: 'submit' }, payload);
    return fetchWithTimeout(base, {
      method: 'POST',
      redirect: 'follow',
      // text/plain حتى لا يُرسل المتصفح طلب preflight (OPTIONS) غير المدعوم في Apps Script
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    }, 25000).then(function (res) {
      if (!res.ok) throw new Error('HTTP_' + res.status);
      return res.json();
    }).then(function (data) {
      if (!data || data.ok !== true) {
        const err = new Error((data && data.error) || 'SUBMIT_FAILED');
        err.code = (data && data.error) || 'SUBMIT_FAILED';
        throw err;
      }
      return data;
    });
  }

  window.Histo = {
    CFG: CFG,
    DATA: DATA,
    arDigits: arDigits,
    escapeHtml: escapeHtml,
    normalizeName: normalizeName,
    getTissue: getTissue,
    sectionLabel: sectionLabel,
    partBadge: partBadge,
    partLabel: partLabel,
    partFullTitle: partFullTitle,
    initialOf: initialOf,
    timeAgo: timeAgo,
    formatFullDate: formatFullDate,
    formatDuration: formatDuration,
    shuffle: shuffle,
    apiConfigured: apiConfigured,
    fetchLeaderboard: fetchLeaderboard,
    submitAttempt: submitAttempt
  };
})();
