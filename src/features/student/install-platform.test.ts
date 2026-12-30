import { describe, expect, it } from "vitest";
import { detectInstallMode } from "./install-platform";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15";
const phone = { isPhone: true, isDesktopPointer: false, isStandalone: false };
const desktop = { isPhone: false, isDesktopPointer: true, isStandalone: false };

describe("detectInstallMode", () => {
  it("shows the Share-sheet hint on iPhone Safari", () => {
    expect(detectInstallMode({ userAgent: IPHONE, ...phone })).toBe("ios");
  });
  it("shows the browser-menu hint on Android", () => {
    expect(detectInstallMode({ userAgent: ANDROID, ...phone })).toBe("other-mobile");
  });
  it("shows the bookmark hint on desktop", () => {
    expect(detectInstallMode({ userAgent: MAC, ...desktop })).toBe("desktop");
  });
  it("hides when already running standalone", () => {
    expect(detectInstallMode({ userAgent: IPHONE, ...phone, isStandalone: true })).toBe("hidden");
    expect(detectInstallMode({ userAgent: MAC, ...desktop, isStandalone: true })).toBe("hidden");
  });
  it("hides on devices that are neither phone nor desktop", () => {
    expect(detectInstallMode({ userAgent: MAC, isPhone: false, isDesktopPointer: false, isStandalone: false })).toBe("hidden");
  });
});
