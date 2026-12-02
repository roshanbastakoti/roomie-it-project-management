import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { ChipRow, FieldLabel, FormSheet } from '../components/form-sheet';
import { AppText, Chip, Field } from '../components/ui';
import { daysUntilSunday, formatDue, isoInDays } from '../store/dates';
import { firstName, useHouse } from '../store/house-store';
import type { Repeat } from '../store/types';
import { colors, space } from '../theme';

const repeatOptions: { value: Repeat; label: string }[] = [
  { value: 'none', label: 'Just once' },
  { value: 'weekly', label: 'Every week' },
  { value: 'fortnightly', label: 'Every 2 weeks' },
];

export default function ChoreFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { chores, members, currentUser, isAdmin, addChore, updateChore, deleteChore } = useHouse();
  const existing = chores.find((c) => c.id === id);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [repeat, setRepeat] = useState<Repeat>(existing?.repeat ?? 'weekly');
  // Turn order for repeating chores, in the order people were tapped.
  const [rotation, setRotation] = useState<string[]>(
    existing?.rotation.length ? existing.rotation : members.map((m) => m.id),
  );
  const [assignedTo, setAssignedTo] = useState(existing?.assignedTo ?? currentUser?.id ?? '');
  const [dueDate, setDueDate] = useState(existing?.dueDate ?? isoInDays(daysUntilSunday()));
  const [errors, setErrors] = useState<{ title?: string; rotation?: string }>({});

  // Only the house admin manages chores.
  if (!isAdmin) return <Redirect href="/chores" />;

  const repeats = repeat !== 'none';
  const nameOf = (uid: string) => (uid === currentUser?.id ? 'Me' : firstName(members.find((m) => m.id === uid)?.name ?? ''));

  const toggleTurn = (uid: string) => {
    setRotation((list) => (list.includes(uid) ? list.filter((x) => x !== uid) : [...list, uid]));
    setErrors((e) => ({ ...e, rotation: undefined }));
  };

  const onSave = () => {
    const next = {
      title: title.trim() ? undefined : 'What needs doing?',
      rotation: repeats && rotation.length === 0 ? 'Pick who takes turns' : undefined,
    };
    setErrors(next);
    if (next.title || next.rotation) return;
    const turns = repeats ? rotation : [];
    // Editing keeps whoever's turn it currently is; a new rotation starts with the first person.
    const who = repeats ? (existing && turns.includes(existing.assignedTo) ? existing.assignedTo : turns[0]) : assignedTo;
    const data = { title: title.trim(), repeat, rotation: turns, assignedTo: who, dueDate };
    if (existing) updateChore(existing.id, data);
    else addChore(data);
    router.back();
  };

  const dateOptions = [
    { label: 'Today', iso: isoInDays(0) },
    { label: 'Tomorrow', iso: isoInDays(1) },
    { label: 'Sunday', iso: isoInDays(daysUntilSunday()) },
    { label: 'In a week', iso: isoInDays(7) },
  ].filter((d, i, all) => all.findIndex((x) => x.iso === d.iso) === i);
  // Keep an existing chore's own date selectable alongside the quick picks.
  if (!dateOptions.some((d) => d.iso === dueDate)) dateOptions.unshift({ label: formatDue(dueDate), iso: dueDate });

  return (
    <FormSheet
      title={existing ? 'Edit chore' : 'New chore'}
      saveLabel={existing ? 'Save changes' : 'Add chore'}
      onSave={onSave}
      onDelete={existing ? () => deleteChore(existing.id) : undefined}
      deleteWhat="chore"
    >
      <Field
        label="Chore"
        value={title}
        onChangeText={(t) => {
          setTitle(t);
          setErrors((e) => ({ ...e, title: undefined }));
        }}
        placeholder="e.g. Red bin out"
        autoFocus={!existing}
        error={errors.title}
      />

      <FieldLabel>Repeats</FieldLabel>
      <ChipRow>
        {repeatOptions.map((o) => (
          <Chip key={o.value} label={o.label} selected={repeat === o.value} onPress={() => setRepeat(o.value)} />
        ))}
      </ChipRow>

      {repeats ? (
        <>
          <FieldLabel>Takes turns (tap in order)</FieldLabel>
          <ChipRow>
            {members.map((m) => {
              const turn = rotation.indexOf(m.id);
              return (
                <Chip
                  key={m.id}
                  label={turn >= 0 ? `${turn + 1}. ${nameOf(m.id)}` : nameOf(m.id)}
                  selected={turn >= 0}
                  onPress={() => toggleTurn(m.id)}
                />
              );
            })}
          </ChipRow>
          <AppText
            variant="caption"
            style={{ marginTop: -space.md, marginBottom: space.xl, color: errors.rotation ? colors.danger : colors.inkSoft }}
          >
            {errors.rotation ??
              `When it’s ticked off, it passes to the next person ${repeat === 'weekly' ? 'a week' : 'two weeks'} later.`}
          </AppText>
        </>
      ) : (
        <>
          <FieldLabel>Who’s doing it</FieldLabel>
          <ChipRow>
            {members.map((m) => (
              <Chip key={m.id} label={nameOf(m.id)} selected={assignedTo === m.id} onPress={() => setAssignedTo(m.id)} />
            ))}
          </ChipRow>
        </>
      )}

      <FieldLabel>{repeats ? 'Next due' : 'Due'}</FieldLabel>
      <ChipRow>
        {dateOptions.map((d) => (
          <Chip key={d.iso} label={d.label} selected={dueDate === d.iso} onPress={() => setDueDate(d.iso)} />
        ))}
      </ChipRow>
    </FormSheet>
  );
}
