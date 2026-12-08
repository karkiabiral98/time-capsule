import { formatPostmarkDate } from './postmark-date.js';

test('formatPostmarkDate returns a formatted date string for Kathmandu', () => {
  const result = formatPostmarkDate();

  // Should be a string with day, month, year
  assert.ok(typeof result === 'string');
  assert.ok(result.length > 0);

  // Should contain month abbreviation
  assert.ok(/Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec/.test(result));

  // Should contain day number
  assert.ok(/\d{1,2}/.test(result));

  // Should contain year
  assert.ok(/\d{4}/.test(result));
});