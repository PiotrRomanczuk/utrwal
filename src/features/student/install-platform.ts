export type InstallMode = "hidden" | "android" | "ios" | "other-mobile" | "desktop";

export type PlatformSignals = {
  userAgent: string;
  isStandalone: boolean;
  /** Touch device with a narrow viewport. */
  isPhone: boolean;
  /** Mouse-like primary pointer. */
  isDesktopPointer: boolean;
};

/** Which install/bookmark hint fits this browser; "hidden" when none applies (e.g. already installed). */
export function detectInstallMode({ userAgent, isStandalone, isPhone, isDesktopPointer }: PlatformSignals): InstallMode {
  if (isStandalone) return "hidden";
  if (isPhone) return /iphone|ipad|ipod/i.test(userAgent) ? "ios" : "other-mobile";
  return isDesktopPointer ? "desktop" : "hidden";
}
