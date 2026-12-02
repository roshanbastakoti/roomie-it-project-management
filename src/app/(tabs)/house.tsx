import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Alert, Pressable, Share, StyleSheet, View } from 'react-native';

import { AppText, Avatar, Button, Card, Screen, ScreenHeader, SectionTitle } from '../../components/ui';
import { APP_EDITION, APP_VERSION } from '../../lib/app-info';
import { billTotalsFor } from '../../store/bills';
import { formatCents } from '../../store/dates';
import { firstName, useHouse } from '../../store/house-store';
import { totalsFor } from '../../store/money';
import type { User } from '../../store/types';
import { colors, font, radius, space } from '../../theme';

export default function HouseScreen() {
  const {
    currentUser,
    house,
    members,
    isAdmin,
    balances,
    balancesOf,
    bills,
    memberName,
    removeMember,
    makeAdmin,
    newInviteCode,
    leaveHouse,
    signOut,
  } = useHouse();
  if (!currentUser || !house) return null;

  const adminFirst = firstName(memberName(house.adminId));
  const shareCode = () => Share.share({ message: `Join ${house.name} on Roomie with the code ${house.inviteCode}` });

  // Money that's still outstanding for someone, as a short warning line (or null if they're square).
  const moneyWarning = (userId: string, who: string) => {
    const purchases = totalsFor(balancesOf(userId));
    const billMoney = billTotalsFor(userId, bills);
    const owe = purchases.owe + billMoney.oweCents + billMoney.pendingCents;
    const owed = purchases.owed + billMoney.owedCents;
    if (!owe && !owed) return null;
    const parts = [owe ? `owes ${formatCents(owe)}` : '', owed ? `is owed ${formatCents(owed)}` : ''].filter(Boolean);
    return `${who} still ${parts.join(' and ')}. Their balances stay visible after they leave, but it’s easier to settle up first.`;
  };

  const confirmRemove = (m: User) => {
    const warning = moneyWarning(m.id, firstName(m.name));
    Alert.alert(
      `Remove ${firstName(m.name)}?`,
      [warning, 'Their chore turns pass to the next person in each rotation.'].filter(Boolean).join('\n\n'),
      [
        { text: 'Cancel', style: 'cancel' },
        { text: warning ? 'Remove anyway' : 'Remove', style: 'destructive', onPress: () => removeMember(m.id) },
      ],
    );
  };

  const memberActions = (m: User) =>
    Alert.alert(m.name, undefined, [
      {
        text: 'Make admin',
        onPress: () =>
          Alert.alert(`Make ${firstName(m.name)} the admin?`, 'They’ll manage chores and housemates, and you won’t be able to.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Make admin', onPress: () => makeAdmin(m.id) },
          ]),
      },
      { text: 'Remove from house', style: 'destructive', onPress: () => confirmRemove(m) },
      { text: 'Cancel', style: 'cancel' },
    ]);

  const confirmLeave = () => {
    const mine = billTotalsFor(currentUser.id, bills);
    const warning = totalsFor(balances).owe || mine.oweCents || mine.pendingCents ? moneyWarning(currentUser.id, 'You') : null;
    Alert.alert('Moving out?', [warning, `You’ll need a new invite code from ${adminFirst} to rejoin.`].filter(Boolean).join('\n\n'), [
      { text: 'Stay', style: 'cancel' },
      {
        text: 'Leave house',
        style: 'destructive',
        onPress: () => {
          leaveHouse();
          router.replace('/house-setup');
        },
      },
    ]);
  };

  const logOut = () => {
    signOut();
    router.replace('/');
  };

  return (
    <Screen>
      <ScreenHeader
        title={house.name}
        subtitle={`${members.length} ${members.length === 1 ? 'housemate' : 'housemates'}`}
        onAdd={isAdmin ? shareCode : undefined}
        addLabel="Invite housemate"
      />

      {isAdmin ? (
        <Card>
          <View style={styles.invite}>
            <View style={{ flex: 1 }}>
              <AppText variant="label">Invite code</AppText>
              <AppText style={styles.code}>{house.inviteCode}</AppText>
            </View>
            <Button label="Share" icon="share-outline" variant="dark" onPress={shareCode} style={styles.share} />
          </View>
          <View style={styles.inviteFoot}>
            <AppText variant="caption" style={{ flex: 1 }}>
              New housemates enter this code when they sign up.
            </AppText>
            <Pressable onPress={newInviteCode} hitSlop={8}>
              <AppText variant="label" style={{ color: colors.coral }}>
                New code
              </AppText>
            </Pressable>
          </View>
        </Card>
      ) : null}

      <SectionTitle>Housemates</SectionTitle>
      <Card style={{ paddingVertical: space.xs }}>
        {members.map((m, i) => {
          const isHouseAdmin = m.id === house.adminId;
          const canManage = isAdmin && !isHouseAdmin;
          return (
            <Pressable
              key={m.id}
              disabled={!canManage}
              onPress={() => memberActions(m)}
              style={[styles.member, i > 0 && styles.memberDivider]}
              accessibilityHint={canManage ? 'Make admin or remove from house' : undefined}
            >
              <Avatar name={m.name} size={40} />
              <View style={{ flex: 1 }}>
                <AppText variant="bodyStrong">{m.id === currentUser.id ? `${m.name} (you)` : m.name}</AppText>
                <AppText variant="caption">{m.email}</AppText>
              </View>
              {isHouseAdmin ? (
                <View style={styles.badge}>
                  <AppText variant="label" style={{ color: colors.coral, fontSize: 12 }}>
                    Admin
                  </AppText>
                </View>
              ) : canManage ? (
                <Ionicons name="ellipsis-horizontal" size={20} color={colors.inkSoft} />
              ) : null}
            </Pressable>
          );
        })}
      </Card>
      <AppText variant="caption" style={{ marginTop: space.sm }}>
        {isAdmin
          ? 'You manage chores and who lives here. Tap a housemate to hand over admin or remove them.'
          : `${adminFirst} manages chores and housemates.`}
      </AppText>

      <SectionTitle>Your account</SectionTitle>
      <Card style={{ paddingVertical: space.xs }}>
        <View style={styles.member}>
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong">{currentUser.name}</AppText>
            <AppText variant="caption">{currentUser.email}</AppText>
          </View>
        </View>
        <Pressable onPress={() => router.push('/payid-form')} style={[styles.member, styles.memberDivider]}>
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong">PayID</AppText>
            <AppText variant="caption" style={!currentUser.payId && { color: colors.coral }}>
              {currentUser.payId ?? 'Add one so housemates can pay you back'}
            </AppText>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.inkFaint} />
        </Pressable>
      </Card>

      <View style={{ gap: space.sm, marginTop: space.xl }}>
        {isAdmin ? (
          members.length > 1 ? (
            <AppText variant="caption" style={{ textAlign: 'center' }}>
              Moving out? Make someone else admin first.
            </AppText>
          ) : null
        ) : (
          <Button label="I’m moving out" variant="danger" icon="exit-outline" onPress={confirmLeave} />
        )}
        <Button label="Log out" variant="ghost" icon="log-out-outline" onPress={logOut} />
      </View>
      <AppText variant="caption" style={{ textAlign: 'center', marginTop: space.lg, color: colors.inkFaint }}>
        Roomie v{APP_VERSION} · {APP_EDITION}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  invite: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  inviteFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: space.md,
    paddingTop: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  code: { fontFamily: font.bold, fontSize: 24, letterSpacing: 3, color: colors.ink, marginTop: 2 },
  share: { height: 42, paddingHorizontal: space.lg },
  member: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  memberDivider: { borderTopWidth: 1, borderTopColor: colors.line },
  badge: { backgroundColor: colors.coralSoft, paddingHorizontal: 10, height: 24, borderRadius: radius.pill, justifyContent: 'center' },
});
