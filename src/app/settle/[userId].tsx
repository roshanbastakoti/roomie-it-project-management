import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Avatar, Button, Card, Screen } from '../../components/ui';
import { formatCents } from '../../store/dates';
import { firstName, useHouse } from '../../store/house-store';
import { colors, font, radius, space } from '../../theme';

// Roomie doesn't move money. It shows who to pay and how much, the payer transfers
// in their own banking app, and the other person confirms it arrived.
export default function SettleUpScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const { balances, userById, recordPayment } = useHouse();
  const [copied, setCopied] = useState(false);

  const payee = userById(userId);
  const balance = balances.find((b) => b.userId === userId);
  if (!payee || !balance || balance.net >= 0) return null;

  const cents = -balance.net;
  const name = firstName(payee.name);

  const copyPayId = async () => {
    if (!payee.payId) return;
    await Clipboard.setStringAsync(payee.payId);
    setCopied(true);
  };

  const onPaid = () => {
    recordPayment(payee.id, cents / 100);
    router.back();
  };

  return (
    <Screen>
      <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back} accessibilityLabel="Back">
        <Ionicons name="chevron-back" size={26} color={colors.ink} />
      </Pressable>

      <View style={styles.hero}>
        <Avatar name={payee.name} size={72} />
        <AppText variant="caption" style={{ marginTop: space.lg }}>
          You owe {name}
        </AppText>
        <AppText style={styles.amount}>{formatCents(cents)}</AppText>
        <AppText variant="caption">Covers every purchase between you so far</AppText>
      </View>

      <Card style={{ marginTop: space.xl }}>
        <Step n={1} text={payee.payId ? `Copy ${name}’s PayID` : `Ask ${name} for their bank details`} />
        {payee.payId ? (
          <Pressable onPress={copyPayId} style={styles.payId} accessibilityRole="button" accessibilityLabel="Copy PayID">
            <View style={{ flex: 1 }}>
              <AppText variant="label">PayID</AppText>
              <AppText style={styles.payIdValue}>{payee.payId}</AppText>
            </View>
            <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={20} color={copied ? colors.sage : colors.ink} />
          </Pressable>
        ) : (
          <AppText variant="caption" style={{ marginLeft: 36, marginBottom: space.md }}>
            {name} hasn’t added a PayID in Roomie yet.
          </AppText>
        )}
        <Step n={2} text={`Send ${formatCents(cents)} in your banking app`} />
        <Step n={3} text={`Tap below. ${name} confirms once it arrives.`} />
      </Card>

      <Button label={`I’ve paid ${name} ${formatCents(cents)}`} onPress={onPaid} style={{ marginTop: space.xl }} />
    </Screen>
  );
}

function Step({ n, text }: { n: number; text: string }) {
  return (
    <View style={styles.step}>
      <View style={styles.stepDot}>
        <AppText variant="label" style={{ color: colors.surface, fontSize: 12 }}>
          {n}
        </AppText>
      </View>
      <AppText variant="body" style={{ flex: 1 }}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  back: { marginLeft: -6, alignSelf: 'flex-start' },
  hero: { alignItems: 'center', marginTop: space.sm },
  amount: { fontFamily: font.bold, fontSize: 44, lineHeight: 52, letterSpacing: -1, color: colors.ink },
  step: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.md },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payId: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 36,
    marginBottom: space.lg,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.sand,
  },
  payIdValue: { fontFamily: font.semibold, fontSize: 17, color: colors.ink, marginTop: 2 },
});
