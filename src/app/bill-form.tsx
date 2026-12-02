import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { DateField } from '../components/bills';
import { ChipRow, FieldLabel, FormSheet } from '../components/form-sheet';
import { AppText, Card, Chip, Field } from '../components/ui';
import {
  BILL_CATEGORIES,
  MAX_BILL_DESCRIPTION,
  MAX_BILL_TITLE,
  billLeftoverCents,
  billShareCents,
  hasErrors,
  moneyLocked,
  parseAmount,
  validateBill,
  type BillErrors,
} from '../store/bills';
import { addMonths, formatCents, isoInDays } from '../store/dates';
import { firstName, useHouse } from '../store/house-store';
import type { BillCategory } from '../store/types';
import { colors, font, space } from '../theme';

// Add a household bill, edit one, or (?copyOf=<id>) start next month's copy of an earlier bill.
// The cost is split equally between the people ticked under "Split with"; the payer covers leftover cents.
export default function BillFormScreen() {
  const { id, copyOf } = useLocalSearchParams<{ id?: string; copyOf?: string }>();
  const { bills, members, currentUser, addBill, updateBill, deleteBill } = useHouse();
  const existing = bills.find((b) => b.id === id);
  const template = existing ?? bills.find((b) => b.id === copyOf);
  const isCopy = !existing && !!template;
  const me = currentUser?.id ?? '';
  const memberIds = members.map((m) => m.id);

  const [category, setCategory] = useState<BillCategory>(template?.category ?? 'electricity');
  const [title, setTitle] = useState(template?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [amountText, setAmountText] = useState(template ? template.amount.toFixed(2) : '');
  const [billDate, setBillDate] = useState(
    existing?.billDate ?? (isCopy && template ? addMonths(template.billDate, 1) : isoInDays(0)),
  );
  const [dueDate, setDueDate] = useState(
    existing?.dueDate ?? (isCopy && template ? addMonths(template.dueDate, 1) : isoInDays(7)),
  );
  const [paidBy, setPaidBy] = useState(template?.paidBy && memberIds.includes(template.paidBy) ? template.paidBy : me);
  const [splitBetween, setSplitBetween] = useState<string[]>(
    template ? template.splitBetween.filter((uid) => memberIds.includes(uid)) : memberIds,
  );
  const [errors, setErrors] = useState<BillErrors>({});
  const [saving, setSaving] = useState(false);

  const locked = !!existing && moneyLocked(existing);
  const canEdit = !existing || existing.createdBy === me || existing.paidBy === me;
  const nameOf = (uid: string) => (uid === me ? 'Me' : firstName(members.find((m) => m.id === uid)?.name ?? ''));
  const clear = (key: keyof BillErrors) => setErrors((e) => ({ ...e, [key]: undefined }));

  const amount = parseAmount(amountText) ?? 0;
  const draft = { amount, splitBetween };
  const share = splitBetween.length ? billShareCents(draft) : 0;
  const leftover = splitBetween.length ? billLeftoverCents(draft) : 0;
  const others = splitBetween.filter((uid) => uid !== paidBy);

  const toggle = (uid: string) => {
    if (locked) return;
    setSplitBetween((list) => (list.includes(uid) ? list.filter((x) => x !== uid) : [...list, uid]));
    clear('split');
  };

  const onSave = async () => {
    if (saving || !canEdit) return;
    const input = { title, description, category, amountText, billDate, dueDate, paidBy, splitBetween };
    const next = validateBill(input, memberIds);
    if (locked) {
      // Money fields are locked; don't block saving notes because of them.
      delete next.amount;
      delete next.paidBy;
      delete next.split;
    }
    setErrors(next);
    if (hasErrors(next)) return;
    setSaving(true);
    try {
      const result = existing ? await updateBill(existing.id, input) : await addBill(input);
      if (result === 'queued') Alert.alert('Saved on your phone', 'The bill will sync as soon as you’re back online.');
      router.back();
    } catch (e) {
      setSaving(false);
      Alert.alert('Couldn’t save the bill', e instanceof Error ? e.message : 'Try again.');
    }
  };

  return (
    <FormSheet
      title={existing ? 'Edit bill' : isCopy ? 'Next bill' : 'New bill'}
      saveLabel={existing ? 'Save changes' : 'Add bill and split'}
      onSave={onSave}
      saving={saving}
      onDelete={existing && canEdit && !existing.paidShares.length ? () => deleteBill(existing.id) : undefined}
      afterDelete={() => router.dismissTo('/bills')}
      deleteWhat="bill"
    >
      <FieldLabel>Type of bill</FieldLabel>
      <ChipRow>
        {BILL_CATEGORIES.map((c) => (
          <Chip key={c.value} label={c.label} selected={category === c.value} onPress={() => setCategory(c.value)} />
        ))}
      </ChipRow>

      <Field
        label="Bill title"
        value={title}
        onChangeText={(t) => {
          setTitle(t);
          clear('title');
        }}
        placeholder="e.g. Electricity (Sep–Nov)"
        maxLength={MAX_BILL_TITLE}
        error={errors.title}
      />
      <Field
        label="Notes (optional)"
        value={description}
        onChangeText={(t) => {
          setDescription(t);
          clear('description');
        }}
        placeholder="e.g. AGL account, includes late fee"
        maxLength={MAX_BILL_DESCRIPTION}
        multiline
        style={{ height: 84, paddingTop: 14, textAlignVertical: 'top' }}
        error={errors.description}
      />
      <Field
        label="Amount (AUD)"
        value={amountText}
        onChangeText={(t) => {
          setAmountText(t);
          clear('amount');
        }}
        placeholder="0.00"
        keyboardType="decimal-pad"
        editable={!locked}
        error={errors.amount}
      />

      <DateField
        label="Bill date"
        value={billDate}
        onChange={(d) => {
          setBillDate(d);
          clear('billDate');
          clear('dueDate');
        }}
        quickPicks={[
          { label: 'Today', iso: isoInDays(0) },
          { label: 'Yesterday', iso: isoInDays(-1) },
        ]}
        error={errors.billDate}
      />
      <DateField
        label="Pay your share by"
        value={dueDate}
        onChange={(d) => {
          setDueDate(d);
          clear('dueDate');
        }}
        quickPicks={[
          { label: 'In 7 days', iso: isoInDays(7) },
          { label: 'In 14 days', iso: isoInDays(14) },
          { label: 'In a month', iso: addMonths(isoInDays(0), 1) },
        ]}
        error={errors.dueDate}
      />

      <FieldLabel>Who paid the bill?</FieldLabel>
      <ChipRow>
        {members.map((m) => (
          <Chip
            key={m.id}
            label={nameOf(m.id)}
            selected={paidBy === m.id}
            onPress={() => {
              if (locked) return;
              setPaidBy(m.id);
              clear('paidBy');
            }}
          />
        ))}
      </ChipRow>
      {errors.paidBy ? (
        <AppText variant="caption" style={{ color: colors.danger, marginTop: -space.md, marginBottom: space.lg }}>
          {errors.paidBy}
        </AppText>
      ) : null}

      <FieldLabel>Split with</FieldLabel>
      <ChipRow>
        {members.map((m) => (
          <Chip key={m.id} label={nameOf(m.id)} selected={splitBetween.includes(m.id)} onPress={() => toggle(m.id)} />
        ))}
      </ChipRow>

      <Card style={{ backgroundColor: colors.sand, borderColor: colors.sand }}>
        {locked ? (
          <AppText variant="caption">
            Someone has already paid (or said they paid) their share, so the amount, payer and split are locked. You can
            still change the title, notes, type and dates.
          </AppText>
        ) : errors.split ? (
          <AppText variant="caption" style={{ color: colors.danger }}>
            {errors.split}
          </AppText>
        ) : share && others.length ? (
          <>
            <AppText variant="caption">Split {splitBetween.length} ways</AppText>
            <AppText style={{ fontFamily: font.bold, fontSize: 22, color: colors.ink, marginVertical: 2 }}>
              {formatCents(share)} each
            </AppText>
            <AppText variant="caption">
              {others.map(nameOf).join(', ')} will owe {paidBy === me ? 'you' : nameOf(paidBy)} {formatCents(share)}
              {others.length > 1 ? ' each' : ''}.
              {leftover ? ` ${paidBy === me ? 'You cover' : `${nameOf(paidBy)} covers`} the extra ${leftover}c.` : ''}
            </AppText>
          </>
        ) : (
          <AppText variant="caption">
            {amount > 0 ? 'Only the payer is ticked, so nobody owes anything.' : 'Enter the amount to see everyone’s share.'}
          </AppText>
        )}
      </Card>
    </FormSheet>
  );
}
