const IMAGE_UPGRADE_PENDING_KEY = "oma-image-upgrade-pending";

export interface ImageUpgradePendingSession {
  /** Version we expect after upgrade, when known (e.g. parsed from the image file name). */
  targetVersion: string | null;
  /** Installed version recorded when the upgrade started. */
  previousVersion: string;
  startedAt: number;
  /** Route to open after a successful upgrade. */
  successPath?: string;
}

export function readImageUpgradePending(): ImageUpgradePendingSession | null {
  try {
    const raw = sessionStorage.getItem(IMAGE_UPGRADE_PENDING_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as ImageUpgradePendingSession;
    if (
      typeof parsed.previousVersion !== "string" ||
      typeof parsed.startedAt !== "number"
    ) {
      return null;
    }
    return {
      targetVersion:
        typeof parsed.targetVersion === "string" ? parsed.targetVersion : null,
      previousVersion: parsed.previousVersion,
      startedAt: parsed.startedAt,
      successPath:
        typeof parsed.successPath === "string" ? parsed.successPath : undefined,
    };
  } catch {
    return null;
  }
}

export function writeImageUpgradePending(
  session: ImageUpgradePendingSession,
): void {
  sessionStorage.setItem(IMAGE_UPGRADE_PENDING_KEY, JSON.stringify(session));
}

export function clearImageUpgradePending(): void {
  sessionStorage.removeItem(IMAGE_UPGRADE_PENDING_KEY);
}

const listeners = new Set<() => void>();

export function subscribeImageUpgradePending(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyImageUpgradePendingChanged(): void {
  for (const listener of listeners) {
    listener();
  }
}
