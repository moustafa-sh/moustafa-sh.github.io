/* ============================================================
   صفحة الاستعداد: الاسم + الفئة + اختيار الجزء
   ============================================================ */
(function () {
  'use strict';

  const H = window.Histo;
  const Core = H.Core;
  const DATA = H.DATA;

  const form = document.getElementById('setupForm');
  const nameInput = document.getElementById('studentName');
  const nameError = document.getElementById('nameError');
  const formError = document.getElementById('formError');
  const sectionPicker = document.getElementById('sectionPicker');
  const partPicker = document.getElementById('partPicker');
  const resumeBanner = document.getElementById('resumeBanner');
  const startBtn = document.getElementById('startBtn');

  let selectedSection = null;
  let selectedPart = null;

  function renderSections() {
    const labels = [1, 2, 3, 4];
    sectionPicker.innerHTML = labels.map(function (n) {
      return '<button type="button" class="chip-option" data-section="' + n + '" role="radio" aria-checked="false">' +
        H.escapeHtml(H.sectionLabel(n)) + '</button>';
    }).join('');
  }

  function renderParts() {
    const ids = Object.keys(DATA.parts).map(Number).sort(function (a, b) { return a - b; });
    partPicker.innerHTML = ids.map(function (id, idx) {
      const p = DATA.parts[String(id)];
      const count = DATA.tissues.filter(function (t) { return t.part === id; }).length;
      return '<button type="button" class="part-card" data-part="' + id + '" role="radio" aria-checked="false">' +
        '<span class="part-num">0' + (idx + 1) + '</span>' +
        '<span class="part-body">' +
          '<span class="part-label">' + H.escapeHtml(p.label) + '</span>' +
          '<span class="part-title">' + H.escapeHtml(p.description || p.title) + '</span>' +
          '<span class="part-meta">' + H.escapeHtml(H.arDigits(count * 2)) + ' سؤالًا · ' + H.escapeHtml(H.arDigits(count)) + ' اسم + ' + H.escapeHtml(H.arDigits(count)) + ' موقع</span>' +
        '</span>' +
        '<span class="radio-dot" aria-hidden="true"></span>' +
      '</button>';
    }).join('');
  }

  function setSection(n) {
    selectedSection = Number(n);
    sectionPicker.querySelectorAll('.chip-option').forEach(function (btn) {
      const active = Number(btn.getAttribute('data-section')) === selectedSection;
      btn.classList.toggle('selected', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });
    hideFormError();
  }

  function setPart(n) {
    selectedPart = Number(n);
    partPicker.querySelectorAll('.part-card').forEach(function (btn) {
      const active = Number(btn.getAttribute('data-part')) === selectedPart;
      btn.classList.toggle('selected', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });
    hideFormError();
  }

  function showNameError(message) {
    nameError.textContent = message;
    nameError.classList.remove('hidden');
    nameInput.classList.add('invalid');
  }

  function hideNameError() {
    nameError.classList.add('hidden');
    nameInput.classList.remove('invalid');
  }

  function showFormError(message) {
    formError.textContent = message;
    formError.classList.remove('hidden');
  }

  function hideFormError() {
    formError.classList.add('hidden');
    formError.textContent = '';
  }

  function renderResumeBanner() {
    const existing = Core.loadState();
    if (!existing) {
      resumeBanner.classList.add('hidden');
      resumeBanner.innerHTML = '';
      return;
    }
    const answered = existing.answers.filter(function (a) { return a !== null; }).length;
    const total = existing.questions.length;
    resumeBanner.innerHTML =
      '<div class="resume-card">' +
        '<div class="resume-info">' +
          '<span class="resume-kicker">UNFINISHED ATTEMPT</span>' +
          '<p>لديك اختبار غير مكتمل: <strong>' + H.escapeHtml(existing.name) + '</strong>' +
          ' · ' + H.escapeHtml(H.sectionLabel(existing.section)) +
          ' · ' + H.escapeHtml(H.partLabel(existing.part)) +
          ' · ' + H.escapeHtml(H.arDigits(answered)) + '/' + H.escapeHtml(H.arDigits(total)) + ' سؤال</p>' +
        '</div>' +
        '<div class="resume-actions">' +
          '<button type="button" class="btn btn-primary" id="resumeBtn">متابعة الاختبار</button>' +
          '<button type="button" class="btn btn-ghost" id="discardBtn">اختبار جديد</button>' +
        '</div>' +
      '</div>';
    resumeBanner.classList.remove('hidden');

    document.getElementById('resumeBtn').addEventListener('click', function () {
      window.location.href = 'quiz.html';
    });
    document.getElementById('discardBtn').addEventListener('click', function () {
      Core.clearState();
      resumeBanner.classList.add('hidden');
      resumeBanner.innerHTML = '';
    });
  }

  function init() {
    renderSections();
    renderParts();
    renderResumeBanner();

    const prefs = Core.loadPrefs();
    if (prefs.name) nameInput.value = prefs.name;
    if (prefs.section && [1, 2, 3, 4].indexOf(Number(prefs.section)) !== -1) setSection(prefs.section);
    if (prefs.part && [1, 2].indexOf(Number(prefs.part)) !== -1) setPart(prefs.part);

    sectionPicker.addEventListener('click', function (evt) {
      const btn = evt.target.closest('.chip-option');
      if (btn) setSection(btn.getAttribute('data-section'));
    });

    partPicker.addEventListener('click', function (evt) {
      const btn = evt.target.closest('.part-card');
      if (btn) setPart(btn.getAttribute('data-part'));
    });

    nameInput.addEventListener('input', function () {
      hideNameError();
      hideFormError();
    });

    form.addEventListener('submit', function (evt) {
      evt.preventDefault();
      hideFormError();

      const name = H.normalizeName(nameInput.value);
      if (name.length < 2) {
        showNameError('اكتب اسمك أولًا (حرفين على الأقل).');
        nameInput.focus();
        return;
      }
      if (!selectedSection) {
        showFormError('اختر فئتك (١ – ٤) قبل بدء الاختبار.');
        return;
      }
      if (!selectedPart) {
        showFormError('اختر الجزء الذي تريد التمرّن عليه.');
        return;
      }

      Core.savePrefs({ name: name, section: selectedSection, part: selectedPart });
      const state = Core.generateQuiz(selectedPart, name, selectedSection);
      Core.saveState(state);
      startBtn.disabled = true;
      window.location.href = 'quiz.html';
    });
  }

  init();
})();
