/* ============================================================
   منطق الاختبار: توليد الأسئلة، الحفظ المحلي، حساب النتيجة
   ============================================================ */
(function () {
  'use strict';

  const H = window.Histo;
  const DATA = H.DATA;

  const KEYS = {
    state: 'histo.quizState.v1',
    last: 'histo.lastResult.v1',
    prefs: 'histo.prefs.v1'
  };

  function safeGet(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function safeSet(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function safeRemove(key) {
    try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
  }

  function nameKey(t) {
    return (t.name_ar + '|' + t.name_en).trim();
  }

  function locationConflictMap() {
    const map = {};
    (DATA.locationConflictGroups || []).forEach(function (group) {
      group.forEach(function (id) {
        map[id] = (map[id] || []).concat(group);
      });
    });
    return map;
  }

  function buildNameQuestion(tissue, all, conflict) {
    const key = nameKey(tissue);
    const unique = {};
    all.forEach(function (t) {
      if (nameKey(t) !== key && !unique[nameKey(t)]) unique[nameKey(t)] = t;
    });
    const distractors = H.shuffle(Object.keys(unique).map(function (k) { return unique[k]; })).slice(0, 3);
    const options = H.shuffle(
      [{ id: tissue.id, ar: tissue.name_ar, en: tissue.name_en }].concat(
        distractors.map(function (d) { return { id: d.id, ar: d.name_ar, en: d.name_en }; })
      )
    );
    return {
      type: 'name',
      tissueId: tissue.id,
      options: options,
      correct: options.findIndex(function (o) { return o.id === tissue.id; })
    };
  }

  function buildLocationQuestion(tissue, all, conflictMap) {
    const conflicts = conflictMap[tissue.id] || [];
    const pool = all.filter(function (t) {
      return t.location_ar !== tissue.location_ar && conflicts.indexOf(t.id) === -1;
    });
    const unique = {};
    pool.forEach(function (t) {
      if (!unique[t.location_ar]) unique[t.location_ar] = t;
    });
    const distractors = H.shuffle(Object.keys(unique).map(function (k) { return unique[k]; })).slice(0, 3);
    const options = H.shuffle([tissue.location_ar].concat(distractors.map(function (d) { return d.location_ar; })));
    return {
      type: 'location',
      tissueId: tissue.id,
      options: options,
      correct: options.indexOf(tissue.location_ar)
    };
  }

  function generateQuiz(part, name, section) {
    const all = DATA.tissues;
    const partTissues = all.filter(function (t) { return t.part === Number(part); });
    const conflictMap = locationConflictMap();
    const questions = [];

    partTissues.forEach(function (tissue) {
      questions.push(buildNameQuestion(tissue, all, conflictMap));
      questions.push(buildLocationQuestion(tissue, all, conflictMap));
    });

    const shuffled = H.shuffle(questions);
    return {
      v: 1,
      name: name,
      section: Number(section),
      part: Number(part),
      questions: shuffled,
      answers: new Array(shuffled.length).fill(null),
      current: 0,
      startedAt: Date.now()
    };
  }

  function isValidState(state) {
    if (!state || state.v !== 1) return false;
    if (!Array.isArray(state.questions) || !state.questions.length) return false;
    if (!Array.isArray(state.answers) || state.answers.length !== state.questions.length) return false;
    if (!state.name || ![1, 2, 3, 4].includes(Number(state.section)) || ![1, 2].includes(Number(state.part))) return false;
    if (typeof state.current !== 'number' || state.current < 0 || state.current >= state.questions.length) return false;
    const ttl = H.CFG.RESUME_TTL_MS || 24 * 60 * 60 * 1000;
    if (!state.startedAt || Date.now() - state.startedAt > ttl) return false;
    return true;
  }

  function loadState() {
    const state = safeGet(KEYS.state);
    if (!isValidState(state)) {
      if (state) safeRemove(KEYS.state);
      return null;
    }
    state.part = Number(state.part);
    state.section = Number(state.section);
    return state;
  }

  function saveState(state) {
    return safeSet(KEYS.state, state);
  }

  function clearState() {
    safeRemove(KEYS.state);
  }

  function loadLastResult() {
    const res = safeGet(KEYS.last);
    if (!res || res.v !== 1 || !Array.isArray(res.questions)) return null;
    return res;
  }

  function saveLastResult(result) {
    return safeSet(KEYS.last, result);
  }

  function clearLastResult() {
    safeRemove(KEYS.last);
  }

  function loadPrefs() {
    const prefs = safeGet(KEYS.prefs);
    return prefs && typeof prefs === 'object' ? prefs : {};
  }

  function savePrefs(prefs) {
    return safeSet(KEYS.prefs, prefs);
  }

  function newAttemptId() {
    try {
      if (window.crypto && typeof window.crypto.randomUUID === 'function') {
        return window.crypto.randomUUID();
      }
    } catch (e) { /* ignore */ }
    let id = 'att-';
    for (let i = 0; i < 24; i++) id += Math.floor(Math.random() * 16).toString(16);
    return id;
  }

  function selectedText(question, selectedIndex) {
    if (selectedIndex === null || selectedIndex === undefined) return null;
    const opt = question.options[selectedIndex];
    if (opt === undefined) return null;
    if (question.type === 'name') return opt.ar + ' — ' + opt.en;
    return String(opt);
  }

  function correctText(question) {
    return selectedText(question, question.correct);
  }

  function computeResult(state) {
    let score = 0;
    const mistakes = [];
    state.questions.forEach(function (q, i) {
      const selected = state.answers[i];
      if (selected === q.correct) {
        score++;
      } else {
        const tissue = H.getTissue(q.tissueId);
        mistakes.push({
          i: i,
          tissueId: q.tissueId,
          type: q.type,
          page: tissue ? tissue.page : null,
          selected: selectedText(q, selected)
        });
      }
    });
    const total = state.questions.length;
    return {
      v: 1,
      id: newAttemptId(),
      name: state.name,
      section: Number(state.section),
      part: Number(state.part),
      score: score,
      total: total,
      durationSec: Math.max(1, Math.round((Date.now() - state.startedAt) / 1000)),
      questions: state.questions,
      answers: state.answers,
      mistakes: mistakes,
      finishedAt: Date.now(),
      submitted: false,
      ts: null,
      submitError: null
    };
  }

  function toSubmitPayload(result) {
    return {
      id: result.id,
      name: result.name,
      section: result.section,
      part: result.part,
      score: result.score,
      total: result.total,
      duration_sec: result.durationSec,
      mistakes: (result.mistakes || []).map(function (m) {
        return { tissueId: m.tissueId, type: m.type, selected: m.selected };
      })
    };
  }

  window.Histo.Core = {
    KEYS: KEYS,
    generateQuiz: generateQuiz,
    loadState: loadState,
    saveState: saveState,
    clearState: clearState,
    loadLastResult: loadLastResult,
    saveLastResult: saveLastResult,
    clearLastResult: clearLastResult,
    loadPrefs: loadPrefs,
    savePrefs: savePrefs,
    computeResult: computeResult,
    selectedText: selectedText,
    correctText: correctText,
    toSubmitPayload: toSubmitPayload
  };
})();
