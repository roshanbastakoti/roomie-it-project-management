import { describe, expect, it } from '@jest/globals';

import {
  billLeftoverCents,
  billShareCents,
  billTotalsFor,
  collectedCents,
  hasErrors,
  isOverdue,
  isSettled,
  moneyLocked,
  outstandingCents,
  parseAmount,
  shareStatus,
  sortBills,
  stillOwing,
  validateBill,
  type BillInput,
} from '../src/store/bills';
import { isoInDays } from '../src/store/dates';
import type { Bill } from '../src/store/types';

const A = 'roshan';
const B = 'mek';
const C = 'zing';

const makeBill = (over: Partial<Bill> = {}): Bill => ({
  id: 'b1',
  houseId: 'h1',
  title: 'Electricity',
  description: '',
  category: 'electricity',
  amount: 120,
  billDate: '2026-11-28',
  dueDate: isoInDays(7),
  paidBy: A,
  splitBetween: [A, B, C],
  pendingShares: [],
  paidShares: [],
  createdBy: A,
  createdAt: '2026-11-28T10:00:00.000Z',
  ...over,
});

describe('UT-01..06 the brief’s example: $120 electricity paid by A, split 3 ways', () => {
  const bill = makeBill();

  it('UT-01 each share is $40.00 with no leftover cents', () => {
    expect(billShareCents(bill)).toBe(4000);
    expect(billLeftoverCents(bill)).toBe(0);
  });

  it('UT-02 A is the payer, B and C each owe', () => {
    expect(shareStatus(bill, A)).toBe('payer');
    expect(shareStatus(bill, B)).toBe('owes');
    expect(shareStatus(bill, C)).toBe('owes');
    expect(shareStatus(bill, 'someone-else')).toBe('none');
  });

  it('UT-03 A is owed $80 (their own $40 share counts as paid), B and C owe $40 each', () => {
    expect(billTotalsFor(A, [bill]).owedCents).toBe(8000);
    expect(billTotalsFor(B, [bill]).oweCents).toBe(4000);
    expect(billTotalsFor(C, [bill]).oweCents).toBe(4000);
    expect(collectedCents(bill)).toBe(4000); // A's own share
  });

  it('UT-04 B says they paid: still owed until A confirms, and not counted twice', () => {
    const pending = makeBill({ pendingShares: [B] });
    expect(shareStatus(pending, B)).toBe('pending');
    expect(billTotalsFor(B, [pending]).oweCents).toBe(0);
    expect(billTotalsFor(B, [pending]).pendingCents).toBe(4000);
    expect(billTotalsFor(A, [pending]).owedCents).toBe(8000);
    expect(billTotalsFor(A, [pending]).toConfirm).toEqual([{ bill: pending, userId: B }]);
  });

  it('UT-05 A confirms B: A is now owed $40, $80 collected', () => {
    const confirmed = makeBill({ paidShares: [B] });
    expect(billTotalsFor(A, [confirmed]).owedCents).toBe(4000);
    expect(collectedCents(confirmed)).toBe(8000);
    expect(stillOwing(confirmed)).toEqual([C]);
    expect(isSettled(confirmed)).toBe(false);
  });

  it('UT-06 everyone paid: bill is settled, nothing outstanding', () => {
    const done = makeBill({ paidShares: [B, C] });
    expect(isSettled(done)).toBe(true);
    expect(outstandingCents(done)).toBe(0);
    expect(collectedCents(done)).toBe(12000);
    expect(billTotalsFor(A, [done]).owedCents).toBe(0);
  });
});

describe('UT-07..10 rounding and edge cases', () => {
  it('UT-07 $100 split 3 ways: $33.33 each, payer covers 1c', () => {
    const bill = makeBill({ amount: 100 });
    expect(billShareCents(bill)).toBe(3333);
    expect(billLeftoverCents(bill)).toBe(1);
    expect(billShareCents(bill) * 3 + billLeftoverCents(bill)).toBe(10000);
  });

  it('UT-08 floating-point amounts like $0.10 + $0.20 style values stay exact in cents', () => {
    const bill = makeBill({ amount: 89.99 });
    expect(billShareCents(bill)).toBe(2999);
    expect(billLeftoverCents(bill)).toBe(2);
  });

  it('UT-09 payer paying on behalf of others (not in the split): everyone in the split owes', () => {
    const bill = makeBill({ splitBetween: [B, C] });
    expect(billShareCents(bill)).toBe(6000);
    expect(billTotalsFor(A, [bill]).owedCents).toBe(12000);
    expect(collectedCents(bill)).toBe(0);
  });

  it('UT-10 totals add up across several bills and ignore other people’s bills', () => {
    const bills = [
      makeBill({ id: 'b1' }),
      makeBill({ id: 'b2', amount: 90, paidBy: B, createdBy: B }),
      makeBill({ id: 'b3', amount: 60, paidBy: B, splitBetween: [B, C], createdBy: B }),
    ];
    const a = billTotalsFor(A, bills);
    expect(a.owedCents).toBe(8000);
    expect(a.oweCents).toBe(3000);
    expect(a.myUnpaid.map((b) => b.id)).toEqual(['b2']);
    const c = billTotalsFor(C, bills);
    expect(c.oweCents).toBe(4000 + 3000 + 3000);
  });
});

describe('UT-11..13 status helpers', () => {
  it('UT-11 overdue only when unpaid and past the due date', () => {
    expect(isOverdue(makeBill({ billDate: '2026-01-01', dueDate: isoInDays(-1) }))).toBe(true);
    expect(isOverdue(makeBill({ billDate: '2026-01-01', dueDate: isoInDays(-1), paidShares: [B, C] }))).toBe(false);
    expect(isOverdue(makeBill({ dueDate: isoInDays(0) }))).toBe(false);
  });

  it('UT-12 money fields lock once anyone has paid or said they paid', () => {
    expect(moneyLocked(makeBill())).toBe(false);
    expect(moneyLocked(makeBill({ pendingShares: [B] }))).toBe(true);
    expect(moneyLocked(makeBill({ paidShares: [C] }))).toBe(true);
  });

  it('UT-13 history is sorted newest bill date first', () => {
    const sorted = sortBills([
      makeBill({ id: 'old', billDate: '2026-09-01' }),
      makeBill({ id: 'new', billDate: '2026-11-30' }),
      makeBill({ id: 'mid', billDate: '2026-10-15' }),
    ]);
    expect(sorted.map((b) => b.id)).toEqual(['new', 'mid', 'old']);
  });
});

describe('UT-14..15 amount parsing', () => {
  it('UT-14 accepts normal amounts', () => {
    expect(parseAmount('120')).toBe(120);
    expect(parseAmount('120.5')).toBe(120.5);
    expect(parseAmount('$1,200.00')).toBe(1200);
    expect(parseAmount(' 89.99 ')).toBe(89.99);
  });

  it('UT-15 rejects zero, negative, text and too many decimals', () => {
    for (const bad of ['', '0', '0.00', '-5', 'abc', '12.345', '1.2.3', '12,5']) expect(parseAmount(bad)).toBeNull();
  });
});

describe('UT-16..22 form validation (mirrors firestore.rules)', () => {
  const members = [A, B, C];
  const good: BillInput = {
    title: 'Electricity',
    description: '',
    category: 'electricity',
    amountText: '120',
    billDate: '2026-11-28',
    dueDate: '2026-12-05',
    paidBy: A,
    splitBetween: [A, B, C],
  };

  it('UT-16 a complete bill has no errors', () => {
    expect(hasErrors(validateBill(good, members))).toBe(false);
  });
  it('UT-17 title is required and limited to 80 characters', () => {
    expect(validateBill({ ...good, title: '  ' }, members).title).toBeDefined();
    expect(validateBill({ ...good, title: 'x'.repeat(81) }, members).title).toBeDefined();
  });
  it('UT-18 amount must be a positive number up to $100,000', () => {
    expect(validateBill({ ...good, amountText: '' }, members).amount).toBeDefined();
    expect(validateBill({ ...good, amountText: '-1' }, members).amount).toBeDefined();
    expect(validateBill({ ...good, amountText: '100000.01' }, members).amount).toBeDefined();
    expect(validateBill({ ...good, amountText: '100000' }, members).amount).toBeUndefined();
  });
  it('UT-19 dates must be real and the due date not before the bill date', () => {
    expect(validateBill({ ...good, billDate: '2026-02-30' }, members).billDate).toBeDefined();
    expect(validateBill({ ...good, dueDate: '2026-11-01' }, members).dueDate).toBeDefined();
  });
  it('UT-20 payer must be a current housemate', () => {
    expect(validateBill({ ...good, paidBy: 'stranger' }, members).paidBy).toBeDefined();
  });
  it('UT-21 split must have at least one current housemate', () => {
    expect(validateBill({ ...good, splitBetween: [] }, members).split).toBeDefined();
    expect(validateBill({ ...good, splitBetween: [A, 'stranger'] }, members).split).toBeDefined();
  });
  it('UT-22 notes are limited to 300 characters', () => {
    expect(validateBill({ ...good, description: 'x'.repeat(301) }, members).description).toBeDefined();
  });
});
