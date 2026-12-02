import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ChoreRow } from '../../components/rows';
import { AppText, Chip, EmptyState, Screen, ScreenHeader, SectionTitle } from '../../components/ui';
import { firstName, useHouse } from '../../store/house-store';
import { colors, space } from '../../theme';

type Filter = 'all' | 'mine';

export default function ChoresScreen() {
  const { chores, currentUser, house, isAdmin, memberName } = useHouse();
  const [filter, setFilter] = useState<Filter>('all');

  const visible = chores
    .filter((c) => filter === 'all' || c.assignedTo === currentUser?.id)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const todo = visible.filter((c) => !c.isDone);
  const done = visible.filter((c) => c.isDone);

  return (
    <Screen>
      <ScreenHeader
        title="Chores"
        subtitle={`${todo.length} still to do`}
        onAdd={isAdmin ? () => router.push('/chore-form') : undefined}
        addLabel="Add chore"
      />

      {!isAdmin && house ? (
        <AppText variant="caption" style={{ marginTop: -space.md, marginBottom: space.lg, color: colors.inkSoft }}>
          {firstName(memberName(house.adminId))} manages the chore list. Tick yours off when they’re done.
        </AppText>
      ) : null}

      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Chip label="Everyone" selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label="Just me" selected={filter === 'mine'} onPress={() => setFilter('mine')} />
      </View>

      {visible.length === 0 ? (
        <EmptyState
          icon="sparkles-outline"
          title="No chores yet"
          body={isAdmin ? 'Tap + to add one and assign it to a housemate.' : 'Nothing has been assigned yet.'}
        />
      ) : (
        <>
          <SectionTitle>To do</SectionTitle>
          {todo.map((c) => (
            <ChoreRow key={c.id} chore={c} />
          ))}
          {done.length ? (
            <>
              <SectionTitle>Done</SectionTitle>
              {done.map((c) => (
                <ChoreRow key={c.id} chore={c} />
              ))}
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}
