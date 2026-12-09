import { useTranslate } from "@refinedev/core";
import { ArrowRight, Award, HandCoins, type LucideIcon, MessageSquareText, Route, Users } from "lucide-react";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router";
import type { ApiDocument } from "@/client/types.gen";
import { StoredImage } from "@/components/app/stored-image";
import { documentUrl } from "@/lib/api";
import { getLocale, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useB2c } from "./context";

export type B2cTab = { key: string; label: string; description: string; Icon: LucideIcon };

const OPTIONAL_TABS = [
  {
    key: "fair-prices",
    get label() { return t("b2c.fields.fairPrices"); },
    get description() { return t("b2c.descriptions.fairPrices"); },
    Icon: HandCoins,
    enabled: "tabFairPrices",
    order: "orderFairPrices",
  },
  {
    key: "producers",
    get label() { return t("b2c.fields.producers"); },
    get description() { return t("b2c.descriptions.producers"); },
    Icon: Users,
    enabled: "tabProducers",
    order: "orderProducers",
  },
  {
    key: "quality",
    get label() { return t("common.fields.quality"); },
    get description() { return t("b2c.descriptions.quality"); },
    Icon: Award,
    enabled: "tabQuality",
    order: "orderQuality",
  },
  {
    key: "feedback",
    get label() { return t("b2c.fields.feedback"); },
    get description() { return t("b2c.descriptions.feedback"); },
    Icon: MessageSquareText,
    enabled: "tabFeedback",
    order: "orderFeedback",
  },
] as const;

/** The journey, then the tabs the label enables, in the label's order. Each tab is a "chapter" of the page. */
export function useB2cTabs(): B2cTab[] {
  const translate = useTranslate();
  const { settings } = useB2c();
  return [
    {
      key: "journey",
      label: translate("b2c.fields.journey"),
      description: translate("b2c.descriptions.journey"),
      Icon: Route,
    },
    ...OPTIONAL_TABS.filter((tab) => settings[tab.enabled])
      .sort((a, b) => (settings[a.order] ?? 0) - (settings[b.order] ?? 0))
      .map(({ key, label, description, Icon }) => ({ key, label, description, Icon })),
  ];
}

/** The tab the URL shows ("" on the intro). */
export function useCurrentTab() {
  const { base } = useB2c();
  const { pathname } = useLocation();
  return pathname.slice(base.length).replace(/^\//, "").replace(/\/$/, "");
}

/** The page's horizontal frame: nearly the full window, with the pitch pages' side margins. */
export const PAGE = "mx-auto w-full max-w-[1680px] px-4 sm:px-6 lg:px-12";

/** 0 → "01". */
export const chapterNumber = (index: number) => String(index + 1).padStart(2, "0");

/** Numbers the cards a page actually renders, in render order: `const next = numbering(); … index={next()}`. */
export function numbering() {
  let i = 0;
  return () => chapterNumber(i++);
}

/** `2026-12-02` → "2 Dec 2026" in the UI language; today when empty. */
export function formatDate(date?: string) {
  const value = date ? new Date(`${date.slice(0, 10)}T00:00:00`) : new Date();
  if (Number.isNaN(value.getTime())) return date ?? "";
  try {
    return new Intl.DateTimeFormat(getLocale(), { day: "numeric", month: "short", year: "numeric" }).format(value);
  } catch {
    return new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(value);
  }
}

/** Small mono, uppercase label with a dot: the page's wayfinding text (eyebrows, counters, figure labels). */
export function Eyebrow({ children, dot = true, className }: { children: ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] uppercase md:text-xs", className)}>
      {dot && <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

/** A figure over a hairline: mono value, mono label, optional note. */
export function Figure({ value, label, note, className }: { value: ReactNode; label: string; note?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col justify-between gap-1 border-t border-neutral-200 pt-3", className)}>
      <dd className="order-2 font-mono text-3xl font-medium tracking-tight text-neutral-900 md:text-4xl">{value}</dd>
      <dt className="order-1 font-mono text-[11px] tracking-[0.16em] text-neutral-500 uppercase md:text-xs">{label}</dt>
      {note && <dd className="order-3 text-xs text-neutral-500">{note}</dd>}
    </div>
  );
}

/** A rounded call to action with the arrow in its own circle. */
export function PillLink({ to, children, tone = "accent" }: { to: string; children: ReactNode; tone?: "accent" | "light" }) {
  return (
    <Link
      to={to}
      className={cn(
        "group inline-flex h-12 items-center justify-between gap-4 rounded-full py-1 pr-1 pl-6 text-sm font-semibold transition hover:brightness-95 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
        tone === "accent" ? "bg-brand-accent text-brand-accent-foreground" : "bg-white text-neutral-900"
      )}
    >
      {children}
      <span
        className={cn(
          "flex size-10 items-center justify-center rounded-full transition-transform group-hover:translate-x-0.5",
          tone === "accent" ? "bg-white text-neutral-900" : "bg-brand-accent text-brand-accent-foreground"
        )}
      >
        <ArrowRight className="size-4" aria-hidden />
      </span>
    </Link>
  );
}

/** The producer's logo, or its initials on the brand colour. */
export function ProducerMark({ className }: { className?: string }) {
  const { field, producerName } = useB2c();
  const logo = field<ApiDocument>("company.logo")?.storageKey;
  const initials = producerName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return logo ? (
    <StoredImage
      storageKey={logo}
      size="SMALL"
      isPublic
      alt=""
      className={cn("size-9 shrink-0 rounded-lg border border-neutral-200 bg-white object-contain", className)}
    />
  ) : (
    <span
      aria-hidden
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand font-mono text-xs font-semibold tracking-wide text-brand-foreground",
        className
      )}
    >
      {initials || "·"}
    </span>
  );
}

/** "Scanned · Lot …" for a scanned batch (or "Traced batch" when it has no order number). */
export function ScanBadge({ className }: { className?: string }) {
  const translate = useTranslate();
  const { qr, steps } = useB2c();
  if (!steps.length) return null;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-800",
        className
      )}
    >
      <Eyebrow className="md:text-[11px]">
        {qr.orderId ? translate("b2c.texts.scannedLot", { lot: qr.orderId }) : translate("b2c.texts.tracedBatch")}
      </Eyebrow>
    </span>
  );
}

/**
 * Sticky bar: producer mark and product name and, from `md` up, the chapters (beside the name from `lg` up, on a
 * second row below). Phones get the chapters in `B2cBottomNav`. Publishes its height as `--b2c-header` on the page,
 * for content that sticks below it.
 */
export function B2cHeader({ current }: { current: string }) {
  const translate = useTranslate();
  const { base, productName, producerName, productFont } = useB2c();
  const tabs = useB2cTabs();
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const header = ref.current;
    const page = header?.parentElement;
    if (!header || !page) return;
    const observer = new ResizeObserver(() => page.style.setProperty("--b2c-header", `${header.offsetHeight}px`));
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  return (
    <header ref={ref} className="sticky top-0 z-40 border-b border-neutral-200 bg-white">
      <div className="h-1 bg-brand-strip" />
      <div className={cn(PAGE, "flex flex-wrap items-center gap-x-10")}>
        <Link
          to={base}
          className="flex h-16 min-w-0 items-center gap-3 rounded-lg focus-visible:ring-2 focus-visible:ring-brand lg:shrink-0"
        >
          <ProducerMark className="size-10" />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-base font-semibold text-neutral-900" style={productFont}>
              {productName}
            </span>
            {producerName && <span className="truncate text-sm text-neutral-500">{producerName}</span>}
          </span>
        </Link>
        {current !== "" && (
          <nav
            aria-label={translate("b2c.titles.productInformation")}
            className="hidden min-w-0 md:block md:w-full lg:ml-auto lg:w-auto"
          >
            <ul className="-mb-px flex gap-1 overflow-x-auto">
              {tabs.map(({ key, label }, i) => (
                <li key={key}>
                  <NavLink
                    to={`${base}/${key}`}
                    className={cn(
                      "flex h-12 items-center gap-2 border-b-2 px-3 text-[15px] whitespace-nowrap transition-colors lg:h-16",
                      current === key
                        ? "border-brand font-medium text-neutral-900"
                        : "border-transparent text-neutral-600 hover:border-neutral-300 hover:text-neutral-900"
                    )}
                  >
                    <span className={cn("font-mono text-xs", current === key ? "text-brand" : "text-neutral-400")}>
                      {chapterNumber(i)}
                    </span>
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </header>
  );
}

/** Chapter bar fixed to the bottom of the screen on phones. */
export function B2cBottomNav({ current }: { current: string }) {
  const translate = useTranslate();
  const { base } = useB2c();
  const tabs = useB2cTabs();
  return (
    <nav
      aria-label={translate("b2c.titles.productInformation")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto flex max-w-lg">
        {tabs.map(({ key, label, Icon }) => {
          const active = current === key;
          return (
            <li key={key} className="min-w-0 flex-1">
              <NavLink
                to={`${base}/${key}`}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-16 flex-col items-center justify-center gap-1 px-1 text-[11px] leading-none",
                  active ? "font-semibold text-neutral-900" : "text-neutral-500"
                )}
              >
                {active && <span className="absolute inset-x-4 top-0 h-0.5 rounded-b-full bg-brand" />}
                <span
                  className={cn(
                    "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                    active && "bg-brand/10 text-brand"
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="max-w-full truncate">{label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * A chapter's hero band (the label's header image or primary colour): eyebrow with the chapter counter, title and
 * lead, then the content overlapping the band and, at the end, the way to the next chapter. Content uses the page's
 * full width (as the header does); chapters lay their cards out in a grid from `lg` up.
 */
export function B2cMain({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) {
  const { settings, productName, productFont } = useB2c();
  const tabs = useB2cTabs();
  const current = useCurrentTab();
  const index = tabs.findIndex((tab) => tab.key === current);
  const image = settings.headerBackgroundImage?.storageKey;
  return (
    <div className="flex flex-1 flex-col">
      <section
        className="relative overflow-hidden bg-brand bg-cover bg-center text-brand-foreground"
        style={image ? { backgroundImage: `url(${documentUrl(image, true)})` } : undefined}
      >
        {image && <div className="absolute inset-0 bg-gradient-to-b from-black/55 to-black/35" aria-hidden />}
        <div className={cn(PAGE, "relative pt-8 pb-20 md:pt-12 md:pb-24", image && "text-white")}>
          <div className="flex items-center gap-4 border-t border-current/20 pt-3">
            <Eyebrow className="opacity-80">
              <span style={productFont}>{productName}</span>
            </Eyebrow>
            <ScanBadge className="ml-auto hidden sm:inline-flex" />
            {index >= 0 && (
              <Eyebrow dot={false} className="ml-auto opacity-80 sm:ml-0">
                {chapterNumber(index)} / {chapterNumber(tabs.length - 1)}
              </Eyebrow>
            )}
          </div>
          <h1 className="mt-6 max-w-5xl text-4xl font-normal tracking-tight text-balance md:text-6xl xl:text-7xl">{title}</h1>
          {lead && <p className="mt-4 max-w-2xl text-base/relaxed opacity-80 md:text-lg/relaxed">{lead}</p>}
        </div>
      </section>
      <main className={cn(PAGE, "relative -mt-12 flex flex-col gap-4 pb-12 text-sm/relaxed text-brand-text md:-mt-14 md:gap-6 md:pb-16 md:text-[15px]/relaxed")}>
        {children}
        {index >= 0 && index < tabs.length - 1 && <NextChapter tab={tabs[index + 1]} index={index + 1} total={tabs.length} />}
      </main>
    </div>
  );
}

/** Dark panel at the end of a chapter that leads on to the next one. */
function NextChapter({ tab, index, total }: { tab: B2cTab; index: number; total: number }) {
  const translate = useTranslate();
  const { base } = useB2c();
  return (
    <section
      aria-label={translate("b2c.titles.nextChapter")}
      className="b2c-reveal mt-4 flex flex-col gap-6 rounded-2xl bg-neutral-900 p-6 text-white md:flex-row md:items-end md:justify-between md:p-8"
    >
      <div className="flex flex-col gap-3">
        <Eyebrow className="text-white/60">
          {translate("b2c.titles.nextChapter")} · {chapterNumber(index)} / {chapterNumber(total - 1)}
        </Eyebrow>
        <p className="text-2xl font-normal tracking-tight md:text-3xl">{tab.label}</p>
        <p className="max-w-md text-sm text-white/65">{tab.description}</p>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-4 md:flex-col md:items-end md:gap-3">
        <div className="flex min-w-0 gap-1" aria-hidden>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={cn("h-1 w-6 rounded-full", i < index ? "bg-brand-accent" : "bg-white/15")} />
          ))}
        </div>
        <div className="shrink-0">
          <PillLink to={`${base}/${tab.key}`} tone="light">
            {translate("b2c.buttons.continue")}
          </PillLink>
        </div>
      </div>
    </section>
  );
}

/** The cards of a chapter: one column on phones, `cols` from `lg` up. Cards span columns with `lg:col-span-*`. */
export function B2cGrid({ cols = 2, className, children }: { cols?: 2 | 3; className?: string; children: ReactNode }) {
  return (
    <div className={cn("grid gap-4 md:gap-6", cols === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2", className)}>
      {children}
    </div>
  );
}

/** A white panel; `index` ("01") and `title` head it over a hairline. */
export function B2cCard({
  title,
  index,
  action,
  className,
  children,
}: {
  title?: ReactNode;
  index?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "b2c-reveal flex flex-col gap-4 rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.08)] md:p-6",
        className
      )}
    >
      {(title || action || index) && (
        <div className="flex items-start gap-3 border-b border-neutral-100 pb-4">
          {title && <h2 className="text-lg/snug font-medium tracking-tight text-brand-heading md:text-xl/snug">{title}</h2>}
          <div className="ml-auto flex shrink-0 items-center gap-3">
            {action}
            {index && <span className="font-mono text-xs text-neutral-400">{index}</span>}
          </div>
        </div>
      )}
      {children}
    </section>
  );
}

/** Muted line for information the label or batch doesn't have. */
export function B2cEmpty({ children, Icon }: { children: ReactNode; Icon?: LucideIcon }) {
  return (
    <p className="flex items-center gap-2 rounded-xl border border-dashed border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-500">
      {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
      {children}
    </p>
  );
}

/** Label-authored rich text, styled for reading. */
export const PROSE =
  "text-sm/relaxed text-brand-text [&_a]:font-medium [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-2 [&_h1]:mb-2 [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:font-semibold [&_li]:mb-1 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-3 [&_p:last-child]:mb-0 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5";
