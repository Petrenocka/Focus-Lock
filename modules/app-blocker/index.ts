import { requireOptionalNativeModule } from 'expo';

/** Day numbers match `Date.getDay()`: 0 = Sunday ... 6 = Saturday. */
export type BlockerConfig = {
  enabled: boolean;
  blockedPackages: string[];
  /** Minutes since midnight. */
  startMinutes: number;
  /** Minutes since midnight. If not after startMinutes, the window runs overnight. */
  endMinutes: number;
  days: number[];
  /** The QR payload that unlocks the current window. */
  unlockCode: string | null;
  /** Deep link the native side opens when a blocked app is launched. */
  blockScreenUrl: string | null;
};

export type InstalledApp = {
  packageName: string;
  label: string;
  /** PNG data URI. */
  icon: string;
};

export type BlockerStatus = {
  /** A scheduled window is in progress (and blocking is enabled). */
  inWindow: boolean;
  /** In a window and not unlocked by QR: blocked apps cannot be opened. */
  locked: boolean;
  windowEndsAt: number | null;
  unlockedUntil: number;
};

type AppBlockerNativeModule = {
  getInstalledApps(iconSize: number): Promise<InstalledApp[]>;
  getConfig(): BlockerConfig;
  setConfig(config: BlockerConfig): void;
  getStatus(): BlockerStatus;
  unlockCurrentWindow(): number | null;
  isServiceEnabled(): boolean;
  openServiceSettings(): void;
};

/**
 * Null where the platform has no implementation yet (currently iOS and web).
 * iOS will need a Screen Time (FamilyControls) based implementation.
 */
const AppBlocker = requireOptionalNativeModule<AppBlockerNativeModule>('AppBlocker');

export default AppBlocker;
