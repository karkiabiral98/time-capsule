/* ============================================================
   TIME CAPSULE — date field helpers (run with Node, no packages)
   Pure functions for the "Deliver on" YYYY/MM/DD text field.
   The canonical value everywhere else stays "YYYY-MM-DD".
     node tests/date-field.test.js
   ============================================================ */
(function (root) {
  const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function daysInMonth(year, month) {
    if (month === 2 && isLeapYear(year)) return 29;
    return DAYS_IN_MONTH[month - 1];
  }

  function pad2(s) {
    return s.length < 2 ? '0' + s : s;
  }

  // Where the user's separators sit, and how many digits precede each.
  // A separator only counts as a "real" boundary once it has come after
  // the digits it closes off (4 for the year, 5+ for the month); stray
  // separators buried inside the year digits are simply stripped.
  function sepsInfo(raw) {
    let digitsBefore = 0;
    let count = 0;
    let first = -1;
    let second = -1;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (ch >= '0' && ch <= '9') {
        digitsBefore++;
      } else if (ch === '/' || ch === '-') {
        count++;
        if (count === 1) first = digitsBefore;
        else if (count === 2) second = digitsBefore;
      }
    }
    return { first: first, second: second };
  }

  // One shared formatter. `padDay` is false while the user is typing (the
  // day is the open, trailing segment) and true in normalizeFinal (on
  // blur or a pasted full date, when the day is complete).
  //
  // Keystroke-safe + idempotent: a month is padded ONLY when it is
  // complete (the user has moved past it); the day is never padded while
  // typing; and no typed digit is ever dropped, because we re-lay-out the
  // digit stream instead of truncating it with a prefix regex.
  function shape(raw, padDay) {
    if (typeof raw !== 'string') return '';
    const digits = raw.replace(/\D/g, '');
    if (digits === '') return '';
    const d = digits.length;
    const year = digits.slice(0, 4);
    const info = sepsInfo(raw);
    const hasDay = info.second >= 5 || d > 6;
    if (!hasDay) {
      // No day yet: the month (if any) is still open, so show it exactly
      // as typed — never pad it.
      const afterYear = d > 4 || info.first >= 4;
      if (!afterYear) return year;
      return year + '/' + digits.slice(4);
    }
    // A real 2nd separator (or 7+ digits) means the day has started, so
    // the month is COMPLETE and gets padded. The separator's position
    // tells us the month width: "2027/1/20" has it after 5 digits
    // (1-digit month), "2027/01/20" after 6. Digits-only "20270120"
    // means a 2-digit month.
    const monthEnd = info.second >= 5 ? Math.min(6, info.second) : 6;
    const day = digits.slice(monthEnd);
    let out = year + '/' + pad2(digits.slice(4, monthEnd));
    if (day !== '') out += '/' + (padDay ? pad2(day) : day);
    else out += '/'; // day slot opened, day still empty: keep the slash
    return out;
  }

  // Auto-insert "/" while typing. Digits-only ("20270120") gets slashes
  // after the 4th and 6th digit; a pasted or hand-typed year-first date
  // ("2027-01-20", "2027/1/20") is normalised to "YYYY/MM/DD" without
  // ever truncating the digits still being typed.
  function formatTyping(raw) {
    return shape(raw, false);
  }

  // Final form: like formatTyping, but the trailing day is padded too
  // ("2027/1/5" -> "2027/01/05"). Used on blur and on a full pasted date.
  function normalizeFinal(raw) {
    return shape(raw, true);
  }

  // Strict: a real calendar date. Month 1–12, day valid for that
  // month (leap years included). Accepts "YYYY/MM/DD" and
  // "YYYY-MM-DD", zero-padded or not; anything else is null.
  function parseYmd(str) {
    if (typeof str !== 'string') return null;
    const m = str.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})$/);
    if (!m) return null;
    const y = parseInt(m[1], 10);
    const mo = parseInt(m[2], 10);
    const d = parseInt(m[3], 10);
    if (mo < 1 || mo > 12) return null;
    if (d < 1 || d > daysInMonth(y, mo)) return null;
    return { y: y, m: mo, d: d };
  }

  // {y, m, d} -> canonical "YYYY-MM-DD". null for out-of-range parts.
  function toIso(parts) {
    if (!parts || typeof parts !== 'object') return null;
    const y = parts.y;
    const mo = parts.m;
    const d = parts.d;
    if (!Number.isInteger(y) || !Number.isInteger(mo) || !Number.isInteger(d)) return null;
    if (y < 0 || y > 9999 || mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
    return String(y).padStart(4, '0') + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }

  // "YYYY-MM-DD" -> {y, m, d} (strict, like parseYmd) or null.
  function fromIso(str) {
    if (typeof str !== 'string') return null;
    const m = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    const y = parseInt(m[1], 10);
    const mo = parseInt(m[2], 10);
    const d = parseInt(m[3], 10);
    if (mo < 1 || mo > 12) return null;
    if (d < 1 || d > daysInMonth(y, mo)) return null;
    return { y: y, m: mo, d: d };
  }

  const api = {
    formatTyping: formatTyping,
    normalizeFinal: normalizeFinal,
    parseYmd: parseYmd,
    toIso: toIso,
    fromIso: fromIso,
  };

  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.TCDateField = api;
  }
})(typeof self !== 'undefined' ? self : this);
