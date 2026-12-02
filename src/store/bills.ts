// Household bills: the maths and validation, kept free of Firebase and React so it can be unit
// tested (see __tests__/bills-test.ts). All money is handled in whole cents, like money.ts.
//
// Worked example (the one from the project brief): Roshan pays a $120 electricity bill split
// between Roshan, Mek and Zing. Each share is $40. Roshan's own $40 counts as paid because he paid
// the whole bill, so Roshan is owed $80, and Mek and Zing each owe $40. When Mek pays, Mek's share
// moves to "paid" and Roshan is owed $40. Nothing is ever counted twice, because a share is
// in exactly one state: owes, pending or paid.

import { daysFromToday, isValidISODate } from './dates';
import { leftoverCents, shareCents, toCents } from './money';
import type { Bill, BillCategory } from './types';

export const MAX_BILL_AMOUNT = 100_000; // matches firestore.rules
export const MAX_BILL_TITLE = 80;
export const MAX_BILL_DESCRIPTION = 300;

export const BILL_CATEGORIES: { value: BillCategory; label: string; icon: string }[] = [
  { value: 'rent', label: 'Rent', icon: 'home-outline' },
  { value: 'electricity', label: 'Electricity', icon: 'flash-outline' },
  { value: 'gas', label: 'Gas', icon: 'flame-outline' },
  { value: 'water', label: 'Water', icon: 'water-outline' },
  { value: 'internet', label: 'Internet', icon: 'wifi-outline' },
  { value: 'other', label: 'Other', icon: 'document-text-outline' },
];

export const categoryInfo = (c: BillCategory) => BILL_CATEGORIES.find((x) => x.value === c) ?? BILL_CATEGORIES[5];

// What each person in the split pays; the payer covers leftover cents (same rule as purchases).
export const billShareCents = (bill: Pick<Bill, 'amount' | 'splitBetween'>) => shareCents(bill);
export const billLeftoverCents = (bill: Pick<Bill, 'amount' | 'splitBetween'>) => leftoverCents(bill);

export type ShareStatus = 'payer' | 'paid' | 'pending' | 'owes' | 'none';

// Where one person stands on one bill.
export function shareStatus(bill: Bill, userId: string): ShareStatus {
  if (userId === bill.paidBy) return 'payer';
  if (!bill.splitBetween.includes(userId)) return 'none';
  if (bill.paidShares.includes(userId)) return 'paid';
  if (bill.pendingShares.includes(userId)) return 'pending';
  return 'owes';
}

// People who still have to pay the payer back (including those waiting for confirmation).
export const stillOwing = (bill: Bill) =>
  bill.splitBetween.filter((id) => id !== bill.paidBy && !bill.paidShares.includes(id));

export const outstandingCents = (bill: Bill) => stillOwing(bill).length * billShareCents(bill);
export const collectedCents = (bill: Bill) => toCents(bill.amount) - outstandingCents(bill);
export const isSettled = (bill: Bill) => stillOwing(bill).length === 0;
export const isOverdue = (bill: Bill) => !isSettled(bill) && daysFromToday(bill.dueDate) < 0;

export type BillTotals = {
  oweCents: number; // my shares nobody has been told about yet
  pendingCents: number; // my shares I've said I paid, waiting for the payer
  owedCents: number; // shares other people still owe me on bills I paid
  myUnpaid: Bill[]; // bills where I still owe my share, soonest due first
  toConfirm: { bill: Bill; userId: string }[]; // shares people say they paid me
};

export function billTotalsFor(me: string, bills: Bill[]): BillTotals {
  const totals: BillTotals = { oweCents: 0, pendingCents: 0, owedCents: 0, myUnpaid: [], toConfirm: [] };
  for (const b of bills) {
    const status = shareStatus(b, me);
    if (status === 'owes') {
      totals.oweCents += billShareCents(b);
      totals.myUnpaid.push(b);
    } else if (status === 'pending') {
      totals.pendingCents += billShareCents(b);
    } else if (status === 'payer') {
      totals.owedCents += outstandingCents(b);
      for (const id of b.pendingShares) totals.toConfirm.push({ bill: b, userId: id });
    }
  }
  totals.myUnpaid.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  return totals;
}

// Newest bill first; same date → newest entry first.
export const sortBills = (bills: Bill[]) =>
  [...bills].sort((a, b) => b.billDate.localeCompare(a.billDate) || b.createdAt.localeCompare(a.createdAt));

// Amount, split and payer are locked once anyone has paid or said they paid, so recorded
// payments always match the amounts they were for. Title, notes, category and dates stay editable.
export const moneyLocked = (bill: Bill) => bill.paidShares.length > 0 || bill.pendingShares.length > 0;

// "$120", "120.5", "1,200.00" → dollars. null if it isn't a positive amount with at most 2 decimals.
export function parseAmount(text: string): number | null {
  const clean = text.trim().replace(/^\$/, '').replace(/,(?=\d{3}(\D|$))/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const value = Number(clean);
  return value > 0 ? Math.round(value * 100) / 100 : null;
}

export type BillInput = {
  title: string;
  description: string;
  category: BillCategory;
  amountText: string;
  billDate: string;
  dueDate: string;
  paidBy: string;
  splitBetween: string[];
};

export type BillErrors = Partial<Record<'title' | 'description' | 'amount' | 'billDate' | 'dueDate' | 'paidBy' | 'split', string>>;

// Every field the form collects, checked the same way the security rules check them.
export function validateBill(input: BillInput, memberIds: string[]): BillErrors {
  const errors: BillErrors = {};
  const title = input.title.trim();
  if (!title) errors.title = 'What is the bill for?';
  else if (title.length > MAX_BILL_TITLE) errors.title = `Keep it under ${MAX_BILL_TITLE} characters`;

  if (input.description.trim().length > MAX_BILL_DESCRIPTION) errors.description = `Keep notes under ${MAX_BILL_DESCRIPTION} characters`;

  const amount = parseAmount(input.amountText);
  if (!input.amountText.trim()) errors.amount = 'Enter the bill amount';
  else if (amount === null) errors.amount = 'Enter an amount like 120 or 120.50';
  else if (amount > MAX_BILL_AMOUNT) errors.amount = 'That amount looks too big';

  if (!isValidISODate(input.billDate)) errors.billDate = 'Pick the bill date';
  if (!isValidISODate(input.dueDate)) errors.dueDate = 'Pick a due date';
  else if (!errors.billDate && input.dueDate < input.billDate) errors.dueDate = 'The due date can’t be before the bill date';

  if (!memberIds.includes(input.paidBy)) errors.paidBy = 'Pick who paid the bill';

  if (!input.splitBetween.length) errors.split = 'Pick at least one person';
  else if (!input.splitBetween.every((id) => memberIds.includes(id))) errors.split = 'Only current housemates can share a bill';

  return errors;
}

export const hasErrors = (errors: BillErrors) => Object.values(errors).some(Boolean);
