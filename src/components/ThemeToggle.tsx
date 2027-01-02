import { Pressable, StyleSheet } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useAppTheme } from '@/lib/theme';

/** Always enabled, including during focus time. */
export function ThemeToggle() {
  const { theme, colors, toggleTheme } = useAppTheme();
  const dark = theme === 'dark';

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel="Dark theme"
      accessibilityState={{ checked: dark }}
      onPress={toggleTheme}
      style={({ pressed }) => [styles.button, pressed && { opacity: 0.6 }]}>
      <Svg
        width={24}
        height={24}
        viewBox="0 0 24 24"
        fill="none"
        stroke={colors.text}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round">
        {dark ? (
          <Path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" />
        ) : (
          <>
            <Circle cx={12} cy={12} r={4.5} />
            <Path d="M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2M4.6 4.6L6 6M18 18l1.4 1.4M4.6 19.4L6 18M18 6l1.4-1.4" />
          </>
        )}
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
