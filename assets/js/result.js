/* ============================================================
   صفحة النتيجة: الملخص + حفظ النتيجة في لوحة الصدارة + مراجعة الإجابات
   ============================================================ */
(function () {
  'use strict';

  const H = window.Histo;
  const Core = H.Core;

  let result = Core.loadLastResult();
  if (!result || !result.questions) {
    window.location.replace('index.html');
    return;
  }

  const el = {
    title: document.getElementById('resultTitle'),
    msg: document.getElementById('resultMsg'),
    badges: document.getElementById('resultBadges'),
    statPct: document.getElementById('statPct'),
    statTime: document.getElementById('statTime'),
    statRank: document.getElementById('statRank'),
    statRankSection: document.getElementById('statRankSection'),
    saveStatus: document.getElementById('saveStatus'),
    scoreFigure: document.getElementById('scoreFigure'),
    scoreBig: document.getElementById('scoreBig'),
    scoreTotal: document.getElementById('scoreTotal'),
    scoreFill: document.getElementById('scoreFill'),
    reviewTabs: document.getElementById('reviewTabs'),
    reviewList: document.getElementById('reviewList'),
    wrongCount: document.getElementById('wrongCount')
  };

  let reviewFilter = 'all';
  let submitting = false;

  /* ---------------- الملخص ---------------- */

  function summaryFor(pct) {
    if (pct >= 100) return { title: 'العلامة الكاملة', msg: 'ما شاء الله — جاوبت على كل الأسئلة صح. جاهز تمامًا للامتحان العملي.' };
    if (pct >= 90) return { title: 'ممتاز — جاهز للامتحان', msg: 'أداء رائع — الأنسجة ومواقعها واضحة عندك.' };
    if (pct >= 75) return { title: 'أحسنت — قريب من الإتقان', msg: 'نتيجة قوية — راجع الأخطاء البسيطة وبتكون جاهز.' };
    if (pct >= 60) return { title: 'جيد — تحتاج مراجعة بسيطة', msg: 'أساسك جيد — راجع الشرائح اللي أخطأت فيها وبعدها أعد المحاولة.' };
    return { title: 'لا بأس — التمرين يصنع الفرق', msg: 'راجع الأنسجة ومواقعها من قسم المراجعة تحت، وبعدها أعد الاختبار وبتشوف الفرق.' };
  }

  function renderSummary() {
    const total = Number(result.total) || result.questions.length;
    const score = Number(result.score) || 0;
    const pct = total ? Math.round((score / total) * 100) : 0;

    const s = summaryFor(pct);
    el.title.textContent = s.title;
    el.msg.textContent = s.msg;
    el.statPct.textContent = pct + '%';
    el.statTime.textContent = H.formatDuration(result.durationSec);
    el.scoreBig.textContent = String(score);
    el.scoreTotal.textContent = String(total);
    el.scoreFill.style.width = pct + '%';
    if (el.scoreFigure) el.scoreFigure.setAttribute('aria-label', 'النتيجة: ' + score + ' من ' + total);

    el.badges.innerHTML =
      '<li>' + H.escapeHtml(result.name) + '</li>' +
      '<li>' + H.escapeHtml(H.sectionLabel(result.section)) + '</li>' +
      '<li>' + H.escapeHtml(H.partLabel(result.part)) + ' — ' + H.escapeHtml((H.DATA.parts[String(result.part)] || {}).title || '') + '</li>';
  }

  /* ---------------- حفظ النتيجة ---------------- */

  function setStatus(kind, html) {
    el.saveStatus.className = 'status' + (kind ? ' ' + kind : '');
    el.saveStatus.innerHTML = html;
  }

  function showDoneStatus() {
    setStatus('done', '<span class="status-dot" aria-hidden="true"></span> تم حفظ نتيجتك في لوحة الصدارة');
  }

  function loadRank() {
    H.fetchLeaderboard().then(function (raw) {
      const attempts = raw.map(function (a) {
        return {
          id: String(a && a.id || ''),
          ts: Number(a && a.ts) || 0,
          score: Number(a && a.score) || 0,
          section: Number(a && a.section) || 0
        };
      }).sort(function (a, b) {
        return (b.score - a.score) || (b.ts - a.ts);
      });

      const idx = attempts.findIndex(function (a) { return a.id === result.id; });
      if (idx === -1) return;
      el.statRank.textContent = '#' + (idx + 1);

      const sameSection = attempts.filter(function (a) { return a.section === Number(result.section); });
      const secIdx = sameSection.findIndex(function (a) { return a.id === result.id; });
      if (secIdx !== -1) el.statRankSection.textContent = '#' + (secIdx + 1);
    }).catch(function () {
      /* لا مشكلة: الترتيب للعرض فقط */
    });
  }

  function submit() {
    if (submitting) return;
    submitting = true;
    setStatus('', '<span class="spinner" aria-hidden="true"></span> جاري حفظ النتيجة في لوحة الصدارة...');

    H.submitAttempt(Core.toSubmitPayload(result)).then(function (res) {
      result.submitted = true;
      result.ts = Number(res && res.ts) || Date.now();
      result.submitError = null;
      Core.saveLastResult(result);
      showDoneStatus();
      loadRank();
    }).catch(function (err) {
      submitting = false;
      let msg = 'تعذّر حفظ النتيجة — تحقق من اتصالك بالإنترنت وحاول مرة أخرى.';
      const code = (err && (err.code || err.message)) || '';
      if (code === 'API_NOT_CONFIGURED') {
        msg = 'قاعدة البيانات غير مربوطة بعد (Google Sheets) — راجع ملف الإعداد ثم أعد المحاولة.';
      }
      result.submitError = msg;
      Core.saveLastResult(result);
      setStatus('error', '<span class="status-dot" aria-hidden="true"></span> ' + H.escapeHtml(msg) + ' <button type="button" class="btn btn-ghost" id="retryBtn">إعادة المحاولة</button>');
      const retryBtn = document.getElementById('retryBtn');
      if (retryBtn) retryBtn.addEventListener('click', submit);
    });
  }

  /* ---------------- مراجعة الإجابات ---------------- */

  function optionText(q, index) {
    if (index === null || index === undefined) return '<span class="your-wrong">لم تُجب</span>';
    const opt = q.options[index];
    if (opt === undefined) return '—';
    if (q.type === 'name') {
      return H.escapeHtml(opt.ar) + ' <span class="en" dir="ltr">' + H.escapeHtml(opt.en) + '</span>';
    }
    return H.escapeHtml(String(opt));
  }

  function reviewItemHtml(q, i) {
    const tissue = H.getTissue(q.tissueId);
    const selected = result.answers[i];
    const correct = selected === q.correct;
    const isName = q.type === 'name';
    const prompt = isName ? 'ما اسم هذا النسيج؟' : 'أين يتواجد هذا النسيج؟';
    const typeLabel = isName ? 'اسم النسيج' : 'مكان التواجد';

    let answersHtml;
    if (correct) {
      answersHtml = '<div class="review-answer">إجابتك: <b class="correct-answer">' + optionText(q, selected) + '</b></div>';
    } else {
      answersHtml = '<div class="review-answer">إجابتك: <b class="your-wrong">' + optionText(q, selected) + '</b></div>' +
        '<div class="review-answer">الإجابة الصحيحة: <b class="correct-answer">' + optionText(q, q.correct) + '</b></div>';
    }

    return '<article class="review-item ' + (correct ? 'correct' : 'wrong') + '">' +
      '<div class="review-thumb">' +
        '<img src="' + H.escapeHtml(tissue ? tissue.image : '') + '" alt="" loading="lazy" draggable="false">' +
      '</div>' +
      '<div class="review-body">' +
        '<div class="review-top">' +
          '<span class="review-status">' + (correct ? 'إجابة صحيحة' : 'إجابة خاطئة') + '</span>' +
          '<span class="review-num">سؤال ' + H.escapeHtml(H.arDigits(i + 1)) + '</span>' +
          '<span class="q-type' + (isName ? '' : ' type-location') + '">' + typeLabel + '</span>' +
        '</div>' +
        '<div class="review-prompt">' + prompt + '</div>' +
        answersHtml +
      '</div>' +
      '</article>';
  }

  function renderReview() {
    const items = [];
    result.questions.forEach(function (q, i) {
      const correct = result.answers[i] === q.correct;
      if (reviewFilter === 'wrong' && correct) return;
      items.push(reviewItemHtml(q, i));
    });

    if (!items.length) {
      el.reviewList.innerHTML = '<div class="notice">ما في أخطاء — علامة كاملة. رجّع "جميع الأسئلة" إذا بدك تشوف كل الإجابات.</div>';
    } else {
      el.reviewList.innerHTML = items.join('');
    }

    if (el.reviewTabs) {
      el.reviewTabs.querySelectorAll('.tab').forEach(function (btn) {
        const active = btn.getAttribute('data-filter') === reviewFilter;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }
  }

  function initReviewTabs() {
    const wrong = Number(result.mistakes ? result.mistakes.length : 0);
    if (el.wrongCount) el.wrongCount.textContent = '(' + H.arDigits(wrong) + ')';
    if (el.reviewTabs) {
      el.reviewTabs.addEventListener('click', function (evt) {
        const btn = evt.target.closest('.tab');
        if (!btn) return;
        reviewFilter = btn.getAttribute('data-filter') || 'all';
        renderReview();
      });
    }
    renderReview();
  }

  /* ---------------- التشغيل ---------------- */

  renderSummary();
  initReviewTabs();

  if (result.submitted) {
    showDoneStatus();
    loadRank();
  } else {
    submit();
  }
})();
