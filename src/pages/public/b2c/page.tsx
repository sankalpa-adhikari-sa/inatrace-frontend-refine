import "@fontsource-variable/sometype-mono";
import { useTranslate } from "@refinedev/core";
import { ArrowUp, Facebook, Globe, Instagram, Mail, PackageX, Phone, Twitter, Youtube } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Link, Outlet, useParams } from "react-router";
import { Spinner } from "@/components/ui/spinner";
import { documentUrl } from "@/lib/api";
import { ep } from "@/lib/endpoints";
import { useApi } from "@/lib/http";
import { cn } from "@/lib/utils";
import { type B2c, B2cContext, useB2c } from "./context";
import { B2cBottomNav, B2cHeader, Eyebrow, PAGE, ProducerMark, useCurrentTab } from "./layout";
import { brandStyle } from "./theme";

const externalLink = (link: string) => (/^https?:\/\//.test(link) ? link : `http://${link}`);

/** `/p-cd/:uuid/:qrTag/*`: the consumer-facing product page a QR code opens. */
export function B2cPage() {
  const translate = useTranslate();
  const { uuid = "", qrTag = "EMPTY" } = useParams();
  const { data: label, isLoading } = useApi(ep.getPublicProductLabelValues, { path: { uid: uuid } });
  const { data: qr, isLoading: qrLoading } = useApi(
    ep.getQRTagPublicData,
    { path: { qrTag }, query: { withHistory: true } },
    { enabled: qrTag !== "EMPTY" }
  );
  useLightTheme();

  const settings = label?.businessToCustomerSettings ?? {};
  useCustomFont("custom-product", settings.productFont?.storageKey);
  useCustomFont("custom-text", settings.textFont?.storageKey);

  const value = useMemo<B2c | null>(() => {
    if (!label) return null;
    const field = <T,>(name: string) => (label.fields?.find((f) => f.name === name)?.value as T | undefined) ?? null;
    const scanned = qrTag !== "EMPTY" ? (qr ?? {}) : {};
    return {
      uuid,
      qrTag,
      base: `/p-cd/${uuid}/${qrTag}`,
      label,
      qr: scanned,
      // Entries without a type are the farmers' deliveries, shown once as "Harvesting".
      steps: (scanned.historyTimeline?.items ?? []).filter((i) => i.type),
      settings,
      productName: field<string>("name") ?? "",
      producerName: scanned.producerName || field<string>("company.name") || "",
      field,
      textFont: settings.textFont ? { fontFamily: "custom-text" } : undefined,
      productFont: settings.productFont ? { fontFamily: "custom-product" } : undefined,
    };
  }, [label, qr, settings, uuid, qrTag]);

  if (isLoading || (qrTag !== "EMPTY" && qrLoading)) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-neutral-50">
        <Spinner className="size-6 text-neutral-400" />
      </div>
    );
  }
  if (!value) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-neutral-50 p-4">
        <div className="flex max-w-sm flex-col items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-8 text-center shadow-sm">
          <span className="flex size-12 items-center justify-center rounded-full bg-neutral-100 text-neutral-500">
            <PackageX className="size-6" aria-hidden />
          </span>
          <p className="text-sm text-neutral-600">{translate("b2c.texts.thisProductPageIsNot")}</p>
        </div>
      </div>
    );
  }

  return (
    <B2cContext.Provider value={value}>
      <B2cShell />
    </B2cContext.Provider>
  );
}

/**
 * The page is designed in the label's colours on light surfaces, so it stays light when the signed-in app uses the
 * dark theme (the theme provider re-applies it on the next theme change after leaving).
 */
function useLightTheme() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("dark")) return;
    root.classList.replace("dark", "light");
    return () => {
      root.classList.replace("light", "dark");
    };
  }, []);
}

/** Registers an uploaded font file as a @font-face for the page. */
function useCustomFont(family: string, storageKey?: string) {
  useEffect(() => {
    if (!storageKey) return;
    const style = document.createElement("style");
    style.textContent = `@font-face { font-family: '${family}'; font-style: normal; font-weight: 400; src: url(${documentUrl(
      storageKey,
      true
    )}); }`;
    document.head.appendChild(style);
    return () => style.remove();
  }, [family, storageKey]);
}

/** Header, the current tab, the footer with the producer's contacts, and (on phones) the tab bar. */
function B2cShell() {
  const translate = useTranslate();
  const { settings, textFont } = useB2c();
  const tab = useCurrentTab();
  // The intro has its own navigation; terms / privacy keep the tab bar with nothing selected.
  const withNav = tab !== "";
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [tab]);

  return (
    <div
      className={cn("flex min-h-svh flex-col bg-neutral-50 font-sans text-neutral-900 antialiased", withNav && "pb-16 md:pb-0")}
      style={{ ...brandStyle(settings), ...textFont }}
    >
      <B2cHeader current={tab} />
      <div className="flex flex-1 flex-col">
        <Outlet />
      </div>
      <B2cFooter />
      {withNav && <B2cBottomNav current={tab} />}
      {scrolled && (
        <button
          type="button"
          aria-label={translate("b2c.buttons.backToTop")}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className={cn(
            "fixed right-4 z-30 flex size-10 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 shadow-lg transition hover:text-neutral-900 md:right-6 md:bottom-6",
            withNav ? "bottom-[calc(5rem+env(safe-area-inset-bottom))]" : "bottom-4"
          )}
        >
          <ArrowUp className="size-4" />
        </button>
      )}
    </div>
  );
}

function B2cFooter() {
  const translate = useTranslate();
  const { field, base, producerName } = useB2c();
  const socials = (
    [
      ["facebook", Facebook],
      ["twitter", Twitter],
      ["instagram", Instagram],
      ["youtube", Youtube],
      ["other", Globe],
    ] as const
  )
    .map(([key, Icon]) => ({ key, Icon, href: field(`company.mediaLinks.${key}`) }))
    .filter((s) => !!s.href);
  const email = field("company.email");
  const phone = field("company.phone");
  const web = field("company.webPage");
  const contacts = [
    email && { key: "email", Icon: Mail, href: `mailto:${email}`, text: email },
    phone && { key: "phone", Icon: Phone, href: `tel:${phone.replace(/\s+/g, "")}`, text: phone },
    web && { key: "web", Icon: Globe, href: externalLink(web), text: web.replace(/^https?:\/\//, "").replace(/\/$/, "") },
  ].filter((c) => !!c);

  return (
    <footer className="border-t border-neutral-200 bg-white">
      <div className={cn(PAGE, "grid gap-8 py-10 md:grid-cols-[1fr_auto]")}>
        <div className="flex flex-col gap-4">
          {producerName && (
            <div className="flex items-center gap-3">
              <ProducerMark />
              <span className="font-semibold text-neutral-900">{producerName}</span>
            </div>
          )}
          {contacts.length > 0 && (
            <ul className="flex flex-col gap-2 text-sm text-neutral-600 sm:flex-row sm:flex-wrap sm:gap-x-6">
              {contacts.map(({ key, Icon, href, text }) => (
                <li key={key}>
                  <a
                    href={href}
                    target={key === "web" ? "_blank" : undefined}
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 hover:text-neutral-900"
                  >
                    <Icon className="size-4 text-neutral-400" aria-hidden />
                    {text}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        {socials.length > 0 && (
          <ul className="flex items-start gap-2 md:justify-end">
            {socials.map(({ key, Icon, href }) => (
              <li key={key}>
                <a
                  href={externalLink(href!)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={key}
                  className="flex size-10 items-center justify-center rounded-full border border-neutral-200 text-neutral-600 transition hover:border-brand hover:text-brand"
                >
                  <Icon className="size-4" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="border-t border-neutral-100">
        <div className={cn(PAGE, "flex flex-col gap-3 py-5 text-sm text-neutral-500 sm:flex-row sm:items-center sm:justify-between")}>
          <Eyebrow dot={false}>
            {translate("b2c.texts.copyrightInatrace", { year: new Date().getFullYear() })}
          </Eyebrow>
          <nav className="flex gap-5">
            <Link to={`${base}/terms-of-use`} className="hover:text-neutral-900">
              {translate("b2c.buttons.termsOfUse")}
            </Link>
            <Link to={`${base}/privacy-policy`} className="hover:text-neutral-900">
              {translate("b2c.buttons.privacyPolicy")}
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
