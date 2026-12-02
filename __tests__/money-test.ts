import { describe, expect, it } from '@jest/globals';

import { addMonths, isValidISODate } from '../src/store/dates';
import { balancesFor, leftoverCents, shareCents, totalsFor } from '../src/store/money';
import type { Expense, Settlement } from '../src/store/types';

// Regression tests for the ORIGINAL Roomie purchase maths (unchanged in v1.1).
const exp = (over: Partial<Expense>): Expense => ({
  id: 'e',
  houseId: 'h',
  title: 'Groceries',
  amount: 90,
  paidBy: 'roshan',
  splitBetween: ['roshan', 'mek', 'zing'],
  createdAt: '2026-11-01T00:00:00.000Z',
  receiptThumb: null,
  ...over,
});

describe('RT-01..04 purchase balances (existing feature)', () => {
  it('RT-01 equal split in whole cents', () => {
    expect(shareCents(exp({ amount: 90 }))).toBe(3000);
    expect(shareCents(exp({ amount: 100 }))).toBe(3333);
    expect(leftoverCents(exp({ amount: 100 }))).toBe(1);
  });

  it('RT-02 payer is owed by everyone else in the split', () => {
    const b = balancesFor('roshan', [exp({})], []);
    expect(b.find((x) => x.userId === 'mek')?.net).toBe(3000);
    expect(totalsFor(b)).toEqual({ owed: 6000, owe: 0, net: 6000 });
  });

  it('RT-03 pending settlements do not change the balance; confirmed ones do', () => {
    const s = (status: Settlement['status']): Settlement => ({
      id: 's', houseId: 'h', fromUser: 'mek', toUser: 'roshan', amount: 30, status, createdAt: '',
    });
    expect(balancesFor('roshan', [exp({})], [s('pending')]).find((x) => x.userId === 'mek')?.net).toBe(3000);
    expect(balancesFor('roshan', [exp({})], [s('confirmed')]).find((x) => x.userId === 'mek')?.net).toBe(0);
  });

  it('RT-04 two people who paid for each other net out', () => {
    const b = balancesFor('roshan', [exp({ amount: 60, splitBetween: ['roshan', 'mek'] }), exp({ amount: 40, paidBy: 'mek', splitBetween: ['roshan', 'mek'] })], []);
    expect(b.find((x) => x.userId === 'mek')?.net).toBe(1000);
  });
});

describe('DT-01..02 date helpers added in v1.1', () => {
  it('DT-01 addMonths clamps to the end of shorter months', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2026-11-15', 1)).toBe('2026-12-15');
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15');
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-28');
  });
  it('DT-02 isValidISODate rejects impossible dates and other formats', () => {
    expect(isValidISODate('2026-12-02')).toBe(true);
    expect(isValidISODate('2026-02-29')).toBe(false);
    expect(isValidISODate('2028-02-29')).toBe(true);
    expect(isValidISODate('02/12/2026')).toBe(false);
  });
});
