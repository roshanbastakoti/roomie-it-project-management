import { router } from 'expo-router';
import { useState } from 'react';

import { FormSheet } from '../components/form-sheet';
import { AppText, Field } from '../components/ui';
import { useHouse } from '../store/house-store';
import { space } from '../theme';

// PayID is the Australian bank-transfer alias (a phone number or email linked to your account).
export default function PayIdFormScreen() {
  const { currentUser, setPayId } = useHouse();
  const [value, setValue] = useState(currentUser?.payId ?? '');
  const [error, setError] = useState('');

  const onSave = () => {
    const clean = value.trim();
    const digits = clean.replace(/[\s-]/g, '');
    const looksValid = clean === '' || clean.includes('@') || /^(\+61|0)4\d{8}$/.test(digits);
    if (!looksValid) return setError('Use the mobile number or email your PayID is registered to');
    setPayId(clean);
    router.back();
  };

  return (
    <FormSheet title="Your PayID" onSave={onSave}>
      <Field
        label="Mobile number or email"
        value={value}
        onChangeText={(t) => {
          setValue(t);
          setError('');
        }}
        placeholder="e.g. 0412 345 678"
        autoCapitalize="none"
        keyboardType="email-address"
        autoFocus
        error={error}
      />
      <AppText variant="caption" style={{ marginTop: space.xs }}>
        Housemates see this when they settle up with you. Roomie never moves money. They pay you from their own banking app.
      </AppText>
    </FormSheet>
  );
}
