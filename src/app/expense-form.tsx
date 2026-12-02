import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { ChipRow, FieldLabel, FormSheet } from '../components/form-sheet';
import { ReceiptPicker } from '../components/receipt-picker';
import { AppText, Card, Chip, Field } from '../components/ui';
import { formatCents } from '../store/dates';
import { firstName, useHouse, useReceipt } from '../store/house-store';
import { leftoverCents, shareCents } from '../store/money';
import { colors, font } from '../theme';

const MAX_AMOUNT = 100_000; // matches firestore.rules
const MAX_TITLE = 80;

// Add a purchase (or edit one you paid for). A receipt photo is required as proof of purchase, and
// the cost is split equally between the people ticked under "Split with" (everyone by default).
// Saving waits for the photo to upload, so if it fails the form stays open with everything filled in.
export default function ExpenseFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { expenses, members, currentUser, addExpense, updateExpense, deleteExpense } = useHouse();
  const existing = expenses.find((e) => e.id === id);

  const saved = useReceipt(existing);
  const [newPhoto, setNewPhoto] = useState<string | null>(null); // taken or picked on this phone
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [amount, setAmount] = useState(existing ? existing.amount.toFixed(2) : '');
  const [splitBetween, setSplitBetween] = useState<string[]>(existing?.splitBetween ?? members.map((m) => m.id));
  const [errors, setErrors] = useState<{ receipt?: string; title?: string; amount?: string; split?: string }>({});

  const value = Number(amount.replace(',', '.'));
  const payerId = existing?.paidBy ?? currentUser?.id ?? '';
  const nameOf = (uid: string) => (uid === currentUser?.id ? 'Me' : firstName(members.find((m) => m.id === uid)?.name ?? ''));
  const draft = { amount: value > 0 ? value : 0, splitBetween };
  const share = splitBetween.length ? shareCents(draft) : 0;
  const leftover = splitBetween.length ? leftoverCents(draft) : 0;
  const others = splitBetween.filter((uid) => uid !== payerId);

  const toggle = (uid: string) => {
    setSplitBetween((list) => (list.includes(uid) ? list.filter((x) => x !== uid) : [...list, uid]));
    setErrors((e) => ({ ...e, split: undefined }));
  };

  const hasReceipt = !!(newPhoto || existing?.receiptThumb || existing?.receiptUrl);

  const onSave = async () => {
    if (saving) return;
    const next = {
      receipt: hasReceipt ? undefined : 'Attach a photo of the receipt',
      title: !title.trim() ? 'What did you buy?' : title.trim().length > MAX_TITLE ? `Keep it under ${MAX_TITLE} characters` : undefined,
      amount: !(value > 0) ? 'Enter the amount you paid' : value > MAX_AMOUNT ? 'That amount looks too big' : undefined,
      split: splitBetween.length ? undefined : 'Pick at least one person',
    };
    setErrors(next);
    if (next.receipt || next.title || next.amount || next.split) return;

    const data = { title: title.trim(), amount: Math.round(value * 100) / 100, splitBetween, newPhoto };
    setSaving(true);
    try {
      const result = existing ? await updateExpense(existing.id, data) : await addExpense(data);
      if (result === 'queued') {
        Alert.alert('Saved on your phone', 'The receipt will upload as soon as you’re back online.');
      }
      router.back();
    } catch (e) {
      setSaving(false);
      Alert.alert('Couldn’t save the purchase', e instanceof Error ? e.message : 'Try again.');
    }
  };

  return (
    <FormSheet
      title={existing ? 'Edit purchase' : 'New purchase'}
      saveLabel={existing ? 'Save changes' : 'Add and split'}
      onSave={onSave}
      saving={saving}
      savingLabel={newPhoto ? 'Uploading receipt…' : 'Saving…'}
      onDelete={existing ? () => deleteExpense(existing.id) : undefined}
      afterDelete={() => router.dismissTo('/expenses')} // also leave the detail screen underneath
      deleteWhat="purchase"
    >
      <ReceiptPicker
        uri={newPhoto ?? saved.preview}
        onChange={(uri) => {
          setNewPhoto(uri);
          setErrors((e) => ({ ...e, receipt: undefined }));
        }}
        error={errors.receipt}
      />

      <Field
        label="What did you buy?"
        value={title}
        onChangeText={setTitle}
        placeholder="e.g. Woolies groceries"
        maxLength={MAX_TITLE}
        error={errors.title}
      />
      <Field
        label="Amount paid (AUD)"
        value={amount}
        onChangeText={setAmount}
        placeholder="0.00"
        keyboardType="decimal-pad"
        error={errors.amount}
      />

      <FieldLabel>Split with</FieldLabel>
      <ChipRow>
        {members.map((m) => (
          <Chip key={m.id} label={nameOf(m.id)} selected={splitBetween.includes(m.id)} onPress={() => toggle(m.id)} />
        ))}
      </ChipRow>

      <Card style={{ backgroundColor: colors.sand, borderColor: colors.sand }}>
        {errors.split ? (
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
              {others.map(nameOf).join(', ')} will owe {payerId === currentUser?.id ? 'you' : nameOf(payerId)} {formatCents(share)}
              {others.length > 1 ? ' each' : ''}.{leftover ? ` You cover the extra ${leftover}c.` : ''}
            </AppText>
          </>
        ) : (
          <AppText variant="caption">
            {value > 0 ? 'Only you are ticked, so nobody owes anything.' : 'Enter the amount to see what everyone owes.'}
          </AppText>
        )}
      </Card>
    </FormSheet>
  );
}
