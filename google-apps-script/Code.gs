/**
 * @OnlyCurrentDoc
 *
 * ============================================================
 *  فحص النسج العملي اسنان — Google Apps Script backend
 * ============================================================
 *  This script turns your Google Sheet into a tiny JSON API:
 *    GET  ?action=leaderboard  -> sorted list of attempts
 *    POST {action:"submit"}    -> append one completed quiz attempt
 *
 *  The first tab of the spreadsheet is used automatically.
 *  Headers are created on first run — do not edit or reorder them.
 *
 *  Deployment steps are in SETUP.md (same folder).
 * ============================================================
 */

var HEADERS = ['id', 'ts', 'timestamp', 'name', 'section', 'part', 'score', 'total', 'duration_sec', 'mistakes'];
var MAX_ATTEMPTS_RETURNED = 500;

/* ------------------------------------------------------------
   Sheet helpers
   ------------------------------------------------------------ */

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheets()[0];

  if (String(sh.getRange(1, 1).getValue()).trim() === '') {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 290);  // id
    sh.setColumnWidth(3, 170);  // timestamp
    sh.setColumnWidth(4, 180);  // name
    sh.setColumnWidth(10, 320); // mistakes
  }
  return sh;
}

/**
 * Build the public leaderboard, sorted by:
 *   1) highest score first
 *   2) newest completion first (server timestamp)
 */
function getLeaderboard_() {
  var sh = getSheet_();
  var lastRow = sh.getLastRow();
  if (lastRow < 2) return [];

  var values = sh.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  var attempts = [];

  for (var i = 0; i < values.length; i++) {
    var r = values[i];
    if (!r[0] || !r[3]) continue;
    attempts.push({
      id: String(r[0]),
      ts: Number(r[1]) || 0,
      timestamp: String(r[2] || ''),
      name: String(r[3]),
      section: Number(r[4]) || 0,
      part: Number(r[5]) || 0,
      score: Number(r[6]) || 0,
      total: Number(r[7]) || 30
    });
  }

  attempts.sort(function (a, b) {
    return (b.score - a.score) || (b.ts - a.ts);
  });

  return attempts.slice(0, MAX_ATTEMPTS_RETURNED);
}

function output_(obj, callback) {
  var json = JSON.stringify(obj);
  if (callback) {
    return ContentService.createTextOutput(callback + '(' + json + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json)
    .setMimeType(ContentService.MimeType.JSON);
}

/* ------------------------------------------------------------
   GET  — leaderboard / ping
   ------------------------------------------------------------ */

function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};

  // JSONP fallback support: only allow a simple, safe callback name
  var callback = params.callback
    ? String(params.callback).replace(/[^A-Za-z0-9_$.]/g, '')
    : '';

  try {
    var action = String(params.action || 'leaderboard');

    if (action === 'ping') {
      return output_({ ok: true, pong: true }, callback);
    }
    if (action === 'leaderboard') {
      return output_({ ok: true, attempts: getLeaderboard_() }, callback);
    }
    return output_({ ok: false, error: 'unknown_action' }, callback);
  } catch (err) {
    return output_({ ok: false, error: 'server_error', message: String(err) }, callback);
  }
}

/* ------------------------------------------------------------
   POST — submit a finished attempt
   ------------------------------------------------------------ */

function doPost(e) {
  try {
    var body = {};

    if (e && e.postData && e.postData.contents) {
      try {
        body = JSON.parse(e.postData.contents);
      } catch (parseErr) {
        body = {};
      }
    }
    // Also accept classic form-encoded posts
    if (e && e.parameter) {
      for (var k in e.parameter) {
        if (body[k] === undefined) body[k] = e.parameter[k];
      }
    }

    var action = String(body.action || 'submit');
    if (action === 'ping') return output_({ ok: true, pong: true });
    if (action !== 'submit') return output_({ ok: false, error: 'unknown_action' });

    return output_(handleSubmit_(body));
  } catch (err) {
    return output_({ ok: false, error: 'server_error', message: String(err) });
  }
}

function handleSubmit_(body) {
  // --- name ---
  var name = String(body.name == null ? '' : body.name).trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 40) {
    return { ok: false, error: 'invalid_name' };
  }

  // --- section (فئة 1–4) & part (1–2) ---
  var section = Number(body.section);
  if ([1, 2, 3, 4].indexOf(section) === -1) {
    return { ok: false, error: 'invalid_section' };
  }
  var part = Number(body.part);
  if ([1, 2].indexOf(part) === -1) {
    return { ok: false, error: 'invalid_part' };
  }

  // --- score (out of 30) ---
  var total = 30;
  var score = Number(body.score);
  if (!isFinite(score) || score < 0 || score > total || Math.floor(score) !== score) {
    return { ok: false, error: 'invalid_score' };
  }

  // --- duration (for your info only; no timer in the quiz) ---
  var duration = Math.round(Number(body.duration_sec) || 0);
  if (!isFinite(duration) || duration < 0) duration = 0;
  duration = Math.min(duration, 86400 * 3);

  // --- mistakes (kept compact for the teacher's review) ---
  var mistakesJson = '[]';
  if (body.mistakes !== undefined && body.mistakes !== null) {
    var raw = body.mistakes;
    if (typeof raw === 'string') {
      try { raw = JSON.parse(raw); } catch (ignore) { raw = []; }
    }
    if (Array.isArray(raw)) {
      var clean = raw.slice(0, 60).map(function (item) {
        item = item || {};
        return {
          tissueId: String(item.tissueId || '').slice(0, 10),
          type: String(item.type || '').slice(0, 10),
          selected: item.selected == null ? null : String(item.selected).slice(0, 180)
        };
      });
      mistakesJson = JSON.stringify(clean);
    }
  }

  // --- idempotency id (prevents duplicate rows on retry / refresh) ---
  var clientId = String(body.id || '').trim();
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(clientId)) {
    clientId = Utilities.getUuid();
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sh = getSheet_();
    var lastRow = sh.getLastRow();

    // If this attempt was already saved, return the existing row (no duplicate)
    if (lastRow > 1) {
      var ids = sh.getRange(2, 1, lastRow - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        if (String(ids[i][0]) === clientId) {
          var existingTs = Number(sh.getRange(i + 2, 2).getValue()) || Date.now();
          return { ok: true, id: clientId, ts: existingTs, duplicate: true };
        }
      }
    }

    var ts = Date.now();
    var iso = new Date(ts).toISOString();

    sh.appendRow([clientId, ts, iso, name, section, part, score, total, duration, mistakesJson]);

    return { ok: true, id: clientId, ts: ts };
  } finally {
    lock.releaseLock();
  }
}

/* ------------------------------------------------------------
   Optional: quick test from the Apps Script editor
   Run this once to verify the connection (creates headers).
   ------------------------------------------------------------ */

function testPing() {
  Logger.log(JSON.stringify({
    ok: true,
    sheetsFirstTab: SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].getName(),
    leaderboardRows: getLeaderboard_().length
  }, null, 2));
}
