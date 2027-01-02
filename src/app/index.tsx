import { router } from 'expo-router';
import type { Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { Card, Notice } from '@/components/ui';
import { type Colors, useThemedStyles } from '@/lib/theme';
import { formatDuration, formatSchedule, formatTime } from '@/lib/time';
import { useBlocker } from '@/lib/useBlocker';
import AppBlocker from '@modules/app-blocker';

export default function Home() {
  const styles = useThemedStyles(createStyles);
  const { supported, state, update } = useBlocker();

  if (!supported || !state) {
    return (
      <View style={styles.container}>
        <Notice>
          App blocking isn’t available on this platform yet. FocusLock works on Android for
          now; iOS support (via Apple’s Screen Time API) is planned.
        </Notice>
      </View>
    );
  }

  const { config, status, serviceEnabled, reminderPermissions } = state;
  const hasCode = !!config.unlockCode;
  const hasApps = config.blockedPackages.length > 0;
  const hasDays = config.days.length > 0;
  const ready = serviceEnabled && hasCode && hasApps && hasDays;

  let statusTitle: string;
  let statusDetail: string;
  if (!config.enabled) {
    statusTitle = 'Off';
    statusDetail = ready ? 'Turn on blocking below.' : 'Finish the setup steps below.';
  } else if (status.locked && status.windowEndsAt) {
    statusTitle = 'Focus time';
    statusDetail = `Apps are blocked until ${formatTime(status.windowEndsAt)}.`;
  } else if (status.inWindow && status.windowEndsAt) {
    statusTitle = 'Unlocked';
    statusDetail = `You scanned your code. Blocking resumes in the next window.`;
  } else {
    statusTitle = 'Waiting';
    statusDetail = `Blocking runs ${formatSchedule(config.startMinutes, config.endMinutes, config.days)}.`;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Card style={status.locked ? styles.statusLocked : undefined}>
        <Text style={[styles.statusTitle, status.locked && { color: '#fff' }]}>{statusTitle}</Text>
        <Text style={[styles.statusDetail, status.locked && { color: '#E0E7FF' }]}>
          {statusDetail}
        </Text>
      </Card>

      {status.locked && (
        <Notice>
          Settings are locked during focus time. Scan your QR code from the block screen to
          unlock.
        </Notice>
      )}

      {config.enabled && !serviceEnabled && (
        <Notice>
          The FocusLock accessibility service is off, so apps are NOT being blocked. Turn it
          back on below.
        </Notice>
      )}

      {config.enabled && config.reminderEnabled && !reminderPermissions.notifications && (
        <Notice>
          The refocus timer can’t ring because notifications are off for FocusLock. Open
          “Refocus timer” below to allow them.
        </Notice>
      )}

      <Text style={styles.sectionTitle}>Setup</Text>
      <Card style={styles.list}>
        <Step
          done={serviceEnabled}
          title="Allow app blocking"
          detail={
            serviceEnabled
              ? 'Accessibility service is on'
              : 'Open Settings › Accessibility › FocusLock and turn it on'
          }
          onPress={() => AppBlocker?.openServiceSettings()}
        />
        <Step
          done={hasCode}
          title="Unlock QR code"
          detail={hasCode ? 'Set up' : 'Print a code or scan one you already have'}
          href="/qr-setup"
        />
        <Step
          done={hasApps}
          title="Apps to block"
          detail={hasApps ? `${config.blockedPackages.length} selected` : 'None selected'}
          href="/apps"
        />
        <Step
          done={hasDays}
          title="Focus hours"
          detail={formatSchedule(config.startMinutes, config.endMinutes, config.days)}
          href="/schedule"
          last
        />
      </Card>

      <Text style={styles.sectionTitle}>Optional</Text>
      <Card style={styles.list}>
        <Step
          done={config.reminderEnabled}
          title="Refocus timer"
          detail={
            config.reminderEnabled
              ? `Rings every ${formatDuration(config.reminderIntervalMinutes)} during focus time`
              : 'Off. Rings regularly to bring you back to focus'
          }
          href="/reminder"
          last
        />
      </Card>

      <Card style={styles.toggleRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.stepTitle}>Blocking</Text>
          <Text style={styles.stepDetail}>
            {status.locked ? "Can't be turned off during focus time" : 'Block the selected apps during focus hours'}
          </Text>
        </View>
        <Switch
          value={config.enabled}
          disabled={status.locked || (!config.enabled && !ready)}
          onValueChange={(enabled) => update({ enabled })}
        />
      </Card>
    </ScrollView>
  );
}

type StepProps = {
  done: boolean;
  title: string;
  detail: string;
  href?: Href;
  onPress?: () => void;
  last?: boolean;
};

function Step({ done, title, detail, href, onPress, last }: StepProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      onPress={onPress ?? (() => href && router.push(href))}
      style={({ pressed }) => [styles.step, !last && styles.stepBorder, pressed && { opacity: 0.6 }]}>
      <View style={[styles.check, done && styles.checkDone]}>
        <Text style={styles.checkMark}>{done ? '✓' : ''}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.stepTitle}>{title}</Text>
        <Text style={styles.stepDetail}>{detail}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const createStyles = (colors: Colors) =>
  StyleSheet.create({
    container: { padding: 16, gap: 12 },
    statusLocked: { backgroundColor: colors.primary, borderColor: colors.primary },
    statusTitle: { fontSize: 26, fontWeight: '700', color: colors.text },
    statusDetail: { fontSize: 15, color: colors.muted, marginTop: 4 },
    sectionTitle: { fontSize: 13, fontWeight: '600', color: colors.muted, marginTop: 8, textTransform: 'uppercase' },
    list: { paddingVertical: 0 },
    step: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
    stepBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
    stepTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
    stepDetail: { fontSize: 13, color: colors.muted, marginTop: 2 },
    check: {
      width: 26,
      height: 26,
      borderRadius: 13,
      borderWidth: 2,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkDone: { backgroundColor: colors.success, borderColor: colors.success },
    checkMark: { color: '#fff', fontWeight: '700' },
    chevron: { fontSize: 24, color: colors.muted },
    toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  });
