/* ============================================================
   الصفحة الرئيسية: لوحة الصدارة (ترتيب عام + حسب الفئة)
   الترتيب: أعلى نتيجة أولًا، ثم الأحدث أولًا
   ============================================================ */
(function () {
  'use strict';

  const H = window.Histo;
  const CFG = H.CFG;

  const tabsEl = document.getElementById('sectionTabs');
  const listEl = document.getElementById('lbList');
  const headEl = document.getElementById('lbHead');
  const emptyEl = document.getElementById('lbEmpty');
  const noticeEl = document.getElementById('lbNotice');
  const lastUpdatedEl = document.getElementById('lastUpdated');
  const refreshBtn = document.getElementById('refreshBtn');
  const livePill = document.getElementById('livePill');
  const totalEl = document.getElementById('boardTotal');

  let attempts = [];
  let filter = 'all';
  let loading = true;
  let failed = false;
  let lastUpdated = null;
  let inFlight = false;

  function normalizeAttempt(a) {
    return {
      id: String((a && a.id) || ''),
      ts: Number(a && a.ts) || 0,
      name: H.normalizeName(a && a.name) || '—',
      section: Number(a && a.section) || 0,
      part: Number(a && a.part) || 0,
      score: Number(a && a.score) || 0,
      total: Number(a && a.total) || 30
    };
  }

  function sortAttempts(list) {
    return list.slice().sort(function (a, b) {
      return (b.score - a.score) || (b.ts - a.ts);
    });
  }

  function filtered() {
    if (filter === 'all') return attempts;
    const sec = Number(filter);
    return attempts.filter(function (a) { return a.section === sec; });
  }

  function tag(text) {
    return '<span class="tag">' + H.escapeHtml(text) + '</span>';
  }

  function rowHtml(a, rank) {
    const rankLabel = rank < 10 ? '0' + rank : String(rank);
    const topClass = rank <= 3 ? ' top-' + rank : '';
    const section = H.sectionLabel(a.section);
    const part = H.partBadge(a.part);
    return '<div class="lb-row' + topClass + '" role="listitem">' +
      '<span class="lb-rank">' + rankLabel + '</span>' +
      '<div class="lb-who">' +
        '<span class="lb-name" title="' + H.escapeHtml(a.name) + '">' + H.escapeHtml(a.name) + '</span>' +
        '<span class="row-meta">' + tag(part) + tag(section) + '</span>' +
      '</div>' +
      '<span class="lb-part col-part">' + tag(part) + '</span>' +
      '<span class="lb-section col-section">' + tag(section) + '</span>' +
      '<span class="lb-score" dir="ltr">' + a.score + '<span>/' + a.total + '</span></span>' +
      '<span class="lb-when col-when" title="' + H.escapeHtml(H.formatFullDate(a.ts)) + '">' + H.escapeHtml(H.timeAgo(a.ts)) + '</span>' +
      '</div>';
  }

  function renderSkeleton() {
    let html = '';
    for (let i = 0; i < 5; i++) html += '<div class="skeleton-row"></div>';
    if (headEl) headEl.classList.remove('hidden');
    emptyEl.classList.add('hidden');
    listEl.innerHTML = html;
    if (totalEl) totalEl.textContent = '';
  }

  function render() {
    if (tabsEl) {
      tabsEl.querySelectorAll('.tab').forEach(function (btn) {
        const active = btn.getAttribute('data-filter') === String(filter);
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }

    if (lastUpdatedEl) {
      lastUpdatedEl.textContent = lastUpdated ? ('آخر تحديث: ' + H.timeAgo(lastUpdated)) : '';
    }

    if (loading) {
      renderSkeleton();
      return;
    }

    if (failed && attempts.length === 0) {
      listEl.innerHTML = '';
      emptyEl.classList.add('hidden');
      if (headEl) headEl.classList.add('hidden');
      if (totalEl) totalEl.textContent = '';
      return;
    }

    const list = filtered();
    if (totalEl) totalEl.textContent = 'المحاولات: ' + H.arDigits(list.length);

    if (!list.length) {
      listEl.innerHTML = '';
      if (headEl) headEl.classList.add('hidden');
      emptyEl.classList.remove('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    if (headEl) headEl.classList.remove('hidden');
    listEl.innerHTML = list.map(function (a, i) { return rowHtml(a, i + 1); }).join('');
  }

  function showNotConfigured() {
    noticeEl.innerHTML = '<div class="notice warn">لوحة الصدارة غير مربوطة بقاعدة البيانات بعد. ' +
      'اتبع خطوات الربط في <code>google-apps-script/SETUP.md</code> ثم ضع رابط الـ Apps Script في ' +
      '<code>assets/js/config.js</code>.</div>';
    listEl.innerHTML = '';
    emptyEl.classList.add('hidden');
    if (headEl) headEl.classList.add('hidden');
    if (lastUpdatedEl) lastUpdatedEl.textContent = 'غير مفعّل';
    if (refreshBtn) refreshBtn.classList.add('hidden');
    if (livePill) livePill.classList.add('hidden');
    if (totalEl) totalEl.textContent = '';
  }

  function showError() {
    noticeEl.innerHTML = '<div class="notice error">تعذّر تحديث لوحة الصدارة.' +
      (attempts.length ? ' تظهر آخر نتائج تم تحميلها.' : '') +
      ' <button type="button" class="btn btn-ghost" id="retryLb">إعادة المحاولة</button></div>';
    const retry = document.getElementById('retryLb');
    if (retry) retry.addEventListener('click', function () { refresh(true); });
  }

  function refresh(manual) {
    if (!H.apiConfigured() || inFlight) return;
    inFlight = true;
    if (refreshBtn) refreshBtn.classList.add('spinning');

    H.fetchLeaderboard().then(function (raw) {
      attempts = sortAttempts(raw.map(normalizeAttempt));
      failed = false;
      loading = false;
      lastUpdated = Date.now();
      noticeEl.innerHTML = '';
      render();
    }).catch(function (err) {
      loading = false;
      failed = true;
      if (err && err.code === 'API_NOT_CONFIGURED') {
        showNotConfigured();
        return;
      }
      showError();
      render();
    }).finally(function () {
      inFlight = false;
      if (refreshBtn) refreshBtn.classList.remove('spinning');
    });
  }

  if (tabsEl) {
    tabsEl.addEventListener('click', function (evt) {
      const btn = evt.target.closest('.tab');
      if (!btn) return;
      filter = btn.getAttribute('data-filter') || 'all';
      render();
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener('click', function () { refresh(true); });
  }

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) refresh(false);
  });

  if (!H.apiConfigured()) {
    showNotConfigured();
  } else {
    renderSkeleton();
    refresh(false);
    setInterval(function () {
      if (!document.hidden) refresh(false);
    }, CFG.REFRESH_MS || 10000);
  }

  // تحديث "آخر تحديث" كل 5 ثوانٍ
  setInterval(function () {
    if (lastUpdated && lastUpdatedEl) {
      lastUpdatedEl.textContent = 'آخر تحديث: ' + H.timeAgo(lastUpdated);
    }
  }, 5000);
})();
