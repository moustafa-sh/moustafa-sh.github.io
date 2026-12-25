/* ============================================================
   صفحة الاختبار: عرض الأسئلة، التنقل، حفظ التقدم
   لا تُحفظ النتيجة في لوحة الصدارة إلا عند الإنهاء.
   ============================================================ */
(function () {
  'use strict';

  const H = window.Histo;
  const Core = H.Core;

  const state = Core.loadState();
  if (!state) {
    window.location.replace('start.html');
    return;
  }

  const partPill = document.getElementById('partPill');
  const quizCount = document.getElementById('quizCount');
  const progressFill = document.getElementById('progressFill');
  const qCard = document.getElementById('qCard');
  const qType = document.getElementById('qType');
  const qPrompt = document.getElementById('qPrompt');
  const qImage = document.getElementById('qImage');
  const optionsEl = document.getElementById('options');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');

  const LETTERS = ['A', 'B', 'C', 'D'];
  let finishing = false;

  function currentQuestion() {
    return state.questions[state.current];
  }

  function optionHtml(q, opt, i) {
    const selected = state.answers[state.current] === i;
    let inner;
    if (q.type === 'name') {
      inner = '<span class="opt-text">' +
        '<span class="opt-ar">' + H.escapeHtml(opt.ar) + '</span>' +
        '<span class="opt-en" dir="ltr">' + H.escapeHtml(opt.en) + '</span>' +
        '</span>';
    } else {
      inner = '<span class="opt-text"><span class="opt-ar">' + H.escapeHtml(opt) + '</span></span>';
    }
    return '<button type="button" class="option' + (selected ? ' selected' : '') + '" data-index="' + i + '" ' +
      'role="radio" aria-checked="' + (selected ? 'true' : 'false') + '">' +
      '<span class="opt-letter">' + LETTERS[i] + '</span>' + inner + '</button>';
  }

  function render() {
    const idx = state.current;
    const total = state.questions.length;
    const q = currentQuestion();
    const tissue = H.getTissue(q.tissueId);
    if (!q || !tissue) {
      window.location.replace('start.html');
      return;
    }

    partPill.textContent = H.partLabel(state.part);
    partPill.title = H.partFullTitle(state.part);
    quizCount.textContent = 'السؤال ' + H.arDigits(idx + 1) + ' من ' + H.arDigits(total);
    const pctDone = Math.round(((idx + 1) / total) * 100);
    progressFill.style.width = (((idx + 1) / total) * 100).toFixed(2) + '%';
    const track = document.querySelector('.progress-track');
    if (track) track.setAttribute('aria-valuenow', String(pctDone));

    const isName = q.type === 'name';
    qType.innerHTML = isName
      ? 'اسم النسيج <span class="mono">/ NAME</span>'
      : 'مكان التواجد <span class="mono">/ SITE</span>';
    qType.classList.toggle('type-location', !isName);
    qPrompt.textContent = isName ? 'ما اسم هذا النسيج؟' : 'أين يتواجد هذا النسيج؟';

    qImage.src = tissue.image;
    qImage.alt = 'شريحة نسيج — السؤال ' + H.arDigits(idx + 1);
    qImage.draggable = false;

    optionsEl.innerHTML = q.options.map(function (opt, i) { return optionHtml(q, opt, i); }).join('');

    prevBtn.disabled = idx === 0;
    const answered = state.answers[idx] !== null && state.answers[idx] !== undefined;
    nextBtn.disabled = !answered;
    nextBtn.textContent = idx === total - 1 ? 'إنهاء وعرض النتيجة' : 'التالي';

    // إعادة تشغيل حركة الظهور بهدوء
    qCard.style.animation = 'none';
    void qCard.offsetWidth;
    qCard.style.animation = '';

    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function selectOption(i) {
    const q = currentQuestion();
    if (i < 0 || i >= q.options.length) return;
    state.answers[state.current] = i;
    Core.saveState(state);

    optionsEl.querySelectorAll('.option').forEach(function (btn) {
      const active = Number(btn.getAttribute('data-index')) === i;
      btn.classList.toggle('selected', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });
    nextBtn.disabled = false;
  }

  function finish() {
    if (finishing) return;
    const total = state.questions.length;
    const unanswered = state.answers.filter(function (a) { return a === null || a === undefined; }).length;
    if (unanswered > 0) {
      // لا يفترض أن يحدث مع زر "التالي" المعطّل، لكن كحماية إضافية
      const firstUnanswered = state.answers.findIndex(function (a) { return a === null || a === undefined; });
      if (firstUnanswered !== -1) {
        state.current = firstUnanswered;
        Core.saveState(state);
        render();
      }
      return;
    }
    finishing = true;
    nextBtn.disabled = true;
    const result = Core.computeResult(state);
    Core.saveLastResult(result);
    Core.clearState();
    window.location.replace('result.html');
  }

  optionsEl.addEventListener('click', function (evt) {
    const btn = evt.target.closest('.option');
    if (!btn) return;
    selectOption(Number(btn.getAttribute('data-index')));
  });

  prevBtn.addEventListener('click', function () {
    if (state.current > 0) {
      state.current--;
      Core.saveState(state);
      render();
    }
  });

  nextBtn.addEventListener('click', function () {
    if (nextBtn.disabled) return;
    if (state.current >= state.questions.length - 1) {
      finish();
      return;
    }
    state.current++;
    Core.saveState(state);
    render();
  });

  // اختصارات لوحة المفاتيح: A/B/C/D أو 1-4 للاختيار، Enter/→ للتالي
  document.addEventListener('keydown', function (evt) {
    if (evt.altKey || evt.ctrlKey || evt.metaKey) return;
    const key = evt.key.toLowerCase();
    const map = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
    if (Object.prototype.hasOwnProperty.call(map, key)) {
      evt.preventDefault();
      selectOption(map[key]);
      return;
    }
    if (key === 'enter' && !nextBtn.disabled) {
      evt.preventDefault();
      nextBtn.click();
    }
  });

  render();
})();
