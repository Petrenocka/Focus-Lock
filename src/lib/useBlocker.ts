import { useFocusEffect } from 'expo-router';
import * as Linking from 'expo-linking';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import AppBlocker, {
  type BlockerConfig,
  type BlockerStatus,
  type ReminderPermissions,
} from '@modules/app-blocker';

export type BlockerState = {
  config: BlockerConfig;
  status: BlockerStatus;
  serviceEnabled: boolean;
  reminderPermissions: ReminderPermissions;
};

function readState(): BlockerState | null {
  if (!AppBlocker) return null;
  return {
    config: AppBlocker.getConfig(),
    status: AppBlocker.getStatus(),
    serviceEnabled: AppBlocker.isServiceEnabled(),
    reminderPermissions: AppBlocker.getReminderPermissions(),
  };
}

/**
 * Reads the blocker state from the native side, which is the source of truth (the
 * accessibility service reads it even when the JS app is not running). Refreshes when
 * the screen gains focus, when the app returns to the foreground (e.g. back from
 * Android settings) and every 30 s so window start/end is reflected.
 */
export function useBlocker() {
  const [state, setState] = useState<BlockerState | null>(readState);

  const refresh = useCallback(() => setState(readState()), []);

  useFocusEffect(refresh);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    const timer = setInterval(refresh, 30_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [refresh]);

  const update = useCallback(
    (patch: Partial<BlockerConfig>) => {
      if (!AppBlocker) return;
      const current = AppBlocker.getConfig();
      AppBlocker.setConfig({
        ...current,
        ...patch,
        blockScreenUrl: Linking.createURL('blocked'),
      });
      refresh();
    },
    [refresh],
  );

  return { supported: AppBlocker !== null, state, refresh, update };
}
