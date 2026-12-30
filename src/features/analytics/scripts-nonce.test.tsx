// @vitest-environment happy-dom
import { act, type ComponentProps } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Clarity } from "./clarity";
import { GoogleAnalytics } from "./ga";

const consent = vi.hoisted(() => ({ value: "granted" as "granted" | "denied" | null }));
vi.mock("./consent", () => ({ useConsent: () => consent.value }));
vi.mock("./config", () => ({ GA_ID: "G-TEST123", CLARITY_ID: "abcdef1234" }));
vi.mock("./track", () => ({ track: vi.fn() }));
// A stand-in that exposes the props next/script receives, without loading anything.
vi.mock("next/script", () => ({
  default: (props: ComponentProps<"script">) => (
    <div data-script={props.id ?? props.src} data-nonce={props.nonce ?? ""} data-inline={props.children ? "yes" : "no"} />
  ),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  consent.value = "granted";
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const script = (id: string) => container.querySelector<HTMLElement>(`[data-script="${id}"]`);

describe("analytics scripts and the CSP nonce", () => {
  it("gives the inline GA4 init the nonce it was handed", async () => {
    await act(async () => root.render(<GoogleAnalytics nonce="abc123" />));
    expect(script("ga-consent")?.dataset.inline).toBe("yes");
    expect(script("ga-consent")?.dataset.nonce).toBe("abc123");
  });

  it("gives the inline Clarity init the nonce it was handed", async () => {
    await act(async () => root.render(<Clarity nonce="abc123" />));
    expect(script("ms-clarity-init")?.dataset.inline).toBe("yes");
    expect(script("ms-clarity-init")?.dataset.nonce).toBe("abc123");
  });

  it("renders no script before consent, nonce or not", async () => {
    consent.value = null;
    await act(async () =>
      root.render(
        <>
          <GoogleAnalytics nonce="abc123" />
          <Clarity nonce="abc123" />
        </>,
      ),
    );
    expect(container.querySelectorAll("[data-script]")).toHaveLength(0);
  });
});
