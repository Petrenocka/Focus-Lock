import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { type Colors, useAppTheme, useThemedStyles } from '@/lib/theme';

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  style?: ViewStyle;
};

export function Button({ title, onPress, variant = 'primary', disabled, style }: ButtonProps) {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.buttonPrimary : styles.buttonSecondary,
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.8 },
        style,
      ]}>
      <Text style={[styles.buttonText, { color: primary ? colors.primaryText : colors.accent }]}>
        {title}
      </Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const styles = useThemedStyles(createStyles);
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Notice({ children }: { children: ReactNode }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.notice}>
      <Text style={styles.noticeText}>{children}</Text>
    </View>
  );
}

const createStyles = (colors: Colors) =>
  StyleSheet.create({
    button: {
      paddingVertical: 14,
      paddingHorizontal: 18,
      borderRadius: 12,
      alignItems: 'center',
    },
    buttonPrimary: { backgroundColor: colors.primary },
    buttonSecondary: { backgroundColor: colors.secondaryBg },
    buttonText: { fontSize: 16, fontWeight: '600' },
    card: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 16,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    notice: {
      backgroundColor: colors.warningBg,
      borderRadius: 12,
      padding: 12,
    },
    noticeText: { color: colors.warningText, fontSize: 14, lineHeight: 20 },
  });
