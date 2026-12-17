/* ============================================================
   TIME CAPSULE — unlock date utility (pure, dependency-free, UMD)
   dateToUnlockIso("YYYY-MM-DD") -> UTC ISO instant of 00:00 in
   Asia/Kathmandu (UTC+05:45) for that date; rejects bad input.
   Test: dateToUnlockIso("2027-03-03") -> "2027-03-02T18:15:00.000Z"
   ============================================================ */

// Asia/Kathmandu is UTC+05:45 = 5 hours 45 minutes = 20700 seconds
// 00:00 in Kathmandu = 18:15 the previous day in UTC (subtract 5h45m)
var KATHMANDU_OFFSET_MS = 5 * 60 * 60 * 1000 + 45 * 60 * 1000; // 20700000

var MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function isLeapYear(y) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function validateYmd(year, month, day) {
  if (year < 0 || month < 1 || month > 12 || day < 1) return false;
  var md = MONTH_DAYS[month - 1];
  if (month === 2 && isLeapYear(year)) md = 29;
  return day <= md;
}

function dateToUnlockIso(dateStr) {
  // Accept "YYYY-MM-DD" or "YYYY/MM/DD"
  var s = String(dateStr).trim();
  if (!/^\d{4}[-/]\d{2}[-/]\d{2}$/.test(s)) {
    throw new Error('Invalid date format. Expected YYYY-MM-DD or YYYY/MM/DD.');
  }
  var parts = s.split(/-|\//);
  if (parts.length !== 3) {
    throw new Error('Invalid date format. Expected YYYY-MM-DD.');
  }
  var year = parseInt(parts[0], 10);
  var month = parseInt(parts[1], 10);
  var day = parseInt(parts[2], 10);

  if (isNaN(year) || isNaN(month) || isNaN(day) || !validateYmd(year, month, day)) {
    throw new Error('Invalid date: ' + dateStr);
  }

  // Create a Date at 00:00 UTC for the given calendar date,
  // then subtract the Kathmandu offset so the result represents
  // 00:00 Kathmandu time expressed in UTC.
  var utcMidnight = new Date(Date.UTC(year, month - 1, day));
  utcMidnight.setTime(utcMidnight.getTime() - KATHMANDU_OFFSET_MS);

  return utcMidnight.toISOString();
}

var root = typeof self !== 'undefined' ? self : this;

// UMD export
if (typeof module === 'object' && module.exports) module.exports = { dateToUnlockIso: dateToUnlockIso };
else root.TCUnlock = { dateToUnlockIso: dateToUnlockIso };