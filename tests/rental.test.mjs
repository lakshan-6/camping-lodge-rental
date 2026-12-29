import test from 'node:test';
import assert from 'node:assert/strict';
import { validRentalDates, restoreRentalDateSelection, nextDate } from '../lib/rental-dates.ts';
import { parsePackageItems } from '../lib/package-items.ts';

test('rental date range is 1 to 90 days and starts today or later', () => {
  const start = '2027-01-01';
  for (const end of ['2027-01-02', '2027-04-01']) assert.ok(validRentalDates(start, end, start));
  for (const end of [start, '2027-02-29', '2027-04-02', null])
    assert.equal(validRentalDates(start, end, start), false);
  assert.equal(validRentalDates(start, '2027-01-03', '2027-01-02'), false);
  assert.equal(nextDate('2028-02-28'), '2028-02-29');
});

test('only matching saved dates stay confirmed', () => {
  const dates = ['2026-12-31', '2027-01-01'];
  assert.deepEqual(restoreRentalDateSelection(dates, dates[0], dates.join('/')).selected, [true, true]);
  assert.deepEqual(restoreRentalDateSelection(dates, dates[0], 'old').selected, [false, false]);
  assert.deepEqual(restoreRentalDateSelection(dates, dates[1], dates.join('/')), {
    dates: ['2027-01-01', '2027-01-02'],
    selected: [false, false],
  });
});

test('package editor accepts arrays and serialized items with positive whole quantities', () => {
  const lines = [{ item_id: 'tent', quantity: 2 }];
  assert.deepEqual(parsePackageItems(lines), lines);
  assert.deepEqual(parsePackageItems(JSON.stringify(lines)), lines);
  for (const quantity of [0, -1, 1.5, '2'])
    assert.equal(parsePackageItems([{ item_id: 'tent', quantity }]), null);
  for (const invalid of ['{', null, [{}]]) assert.equal(parsePackageItems(invalid), null);
});
