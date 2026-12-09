import type { CSSProperties } from "react";
import type { ApiBusinessToCustomerSettings } from "@/client/types.gen";

/** The label editor's defaults (products/product-page/model), used when a label leaves a colour empty. */
const DEFAULTS = {
  primary: "#25265E",
  secondary: "#5DBCCF",
  tertiary: "#F7F7F7",
  heading: "#1C1C1C",
  text: "#262626",
};

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const color = (value: string | undefined, fallback: string) => (value && HEX.test(value.trim()) ? value.trim() : fallback);

/** Relative luminance (WCAG) of a hex colour. */
export function luminance(hex: string) {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = Number.parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** `#rgb` / `#rrggbb` → `0xrrggbb`, for canvas colours. */
export function hexNumber(hex: string) {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  return Number.parseInt(h, 16);
}

const INK = "#1c1917";

/** White or near-black ink, whichever has more contrast on `hex`. */
export function readableOn(hex: string) {
  const l = luminance(hex);
  return 1.05 / (l + 0.05) >= (l + 0.05) / (luminance(INK) + 0.05) ? "#ffffff" : INK;
}

/** The label's primary and secondary colours as hex, for places CSS variables can't reach (map layers). */
export function brandColors(s: ApiBusinessToCustomerSettings) {
  return { primary: color(s.primaryColor, DEFAULTS.primary), secondary: color(s.secondaryColor, DEFAULTS.secondary) };
}

/**
 * The label's B2C colours as CSS variables for the page (`bg-brand`, `text-brand-heading`, … in App.css), with the
 * app's own tokens pointed at them so shared components (checkbox, focus ring, inputs) follow the label's brand.
 */
export function brandStyle(s: ApiBusinessToCustomerSettings): CSSProperties {
  const { primary, secondary } = brandColors(s);
  return {
    "--brand": primary,
    "--brand-foreground": readableOn(primary),
    "--brand-accent": secondary,
    "--brand-accent-foreground": readableOn(secondary),
    "--brand-surface": color(s.tertiaryColor, DEFAULTS.tertiary),
    "--brand-strip": color(s.quaternaryColor, primary),
    "--brand-heading": color(s.headingColor, DEFAULTS.heading),
    "--brand-text": color(s.textColor, DEFAULTS.text),
    "--brand-title": color(s.productTitleColor, color(s.headingColor, DEFAULTS.heading)),
    "--primary": primary,
    "--primary-foreground": readableOn(primary),
    "--ring": primary,
    // Eyebrows, counters and figures (font loaded by ./page).
    "--font-mono": "'Sometype Mono Variable', ui-monospace, SFMono-Regular, Menlo, monospace",
  } as CSSProperties;
}
