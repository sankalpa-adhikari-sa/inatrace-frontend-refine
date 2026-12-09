import { useGetLocale, useTranslate } from "@refinedev/core";
import { ArrowRight, ArrowUp } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { cn } from "@/lib/utils";

/** The Blueberry Labs palette the public pages use: charcoal surfaces, cream text on them, lime accents. */
export const DARK = "#2A2A2A";
export const CREAM = "#f5fbda";
export const LIME = "#b9d175";

/** Full-width frame of the public pages: content runs to 1440px, with side padding that grows with the screen. */
/** Every public section sits 16px from the screen edge, like the header bar above it (Blueberry Labs' px-4). */
export const FRAME = "w-full px-4";

/** The public pages are always light, whatever theme the app uses, and use Sometype Mono for small labels. */
const SURFACE: CSSProperties = {
  colorScheme: "light",
  ["--font-mono" as string]: "'Sometype Mono Variable', ui-monospace, SFMono-Regular, Menlo, monospace",
};

/**
 * LandingPageLayoutComponent / ProductLabelFrontLayoutComponent: a floating logo bar, the page, the footer.
 * The landing page's hero runs under the bar; every other page starts below it.
 */
export function PublicLayout({ children }: { children?: ReactNode }) {
  const translate = useTranslate();
  const landing = useLocation().pathname === "/";
  return (
    <div className="flex min-h-svh flex-col bg-white text-neutral-900" style={SURFACE}>
      {/* The bar is inset 16px, the same as every section, so its edges line up with the page. */}
      <header className="fixed inset-x-4 top-4 z-40">
        <div
          className="flex h-16 items-center justify-between gap-4 rounded-2xl pr-2 pl-4 shadow-md"
          style={{ backgroundColor: DARK, color: CREAM }}
        >
          <Link to="/" className="flex items-center rounded-md focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none">
            <img src="/landing-page/landing-inatrace-logo.png" alt={translate("public.texts.inaTrace")} className="h-8 w-auto md:h-9" />
          </Link>
          <PillLink to="/login" tone="lime">
            {translate("public.buttons.login")}
          </PillLink>
        </div>
      </header>
      <main className={cn("flex flex-1 flex-col", !landing && "pt-20 md:pt-24")}>{children ?? <Outlet />}</main>
      <PublicFooter />
    </div>
  );
}

/** Mono small-caps label with a dot, as on the product page. */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] uppercase md:text-xs", className)}>
      <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  );
}

/** Rounded call to action with an arrow in a white circle; `href` for an outside page, `to` for a route. */
export function PillLink({
  to,
  href,
  tone = "lime",
  children,
}: {
  to?: string;
  href?: string;
  tone?: "lime" | "glass" | "dark";
  children: ReactNode;
}) {
  const className = cn(
    "group inline-flex h-11 shrink-0 items-center gap-3 rounded-full py-1 pr-1 pl-5 text-sm font-semibold tracking-wide uppercase transition focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-white focus-visible:outline-none",
    tone === "lime" && "text-neutral-950 hover:brightness-105",
    tone === "glass" && "bg-white/10 font-medium tracking-normal normal-case text-white ring-1 ring-white/30 backdrop-blur-md ring-inset hover:bg-white/20",
    tone === "dark" && "bg-neutral-950 text-white hover:bg-black"
  );
  const style = tone === "lime" ? { backgroundColor: LIME } : undefined;
  const arrow = (
    <span
      className={cn(
        "flex size-9 items-center justify-center rounded-full transition-transform duration-300 group-hover:-rotate-45",
        tone === "dark" ? "bg-white text-neutral-950" : "bg-white text-neutral-950"
      )}
    >
      <ArrowRight className="size-4" aria-hidden />
    </span>
  );
  return href ? (
    <a href={href} target="_blank" rel="nofollow noreferrer" className={className} style={style}>
      {children}
      {arrow}
    </a>
  ) : (
    <Link to={to ?? "/"} className={className} style={style}>
      {children}
      {arrow}
    </Link>
  );
}

const POLICIES = [
  { to: "/s/cookies", key: "public.buttons.cookiePolicy" },
  { to: "/s/privacy", key: "public.buttons.privacyPolicy" },
  { to: "/s/terms-and-conditions", key: "public.buttons.termsAndConditions" },
] as const;

/** Dark footer with rounded top corners: the logo and what INATrace is, the policies, the partners, back to top. */
export function PublicFooter() {
  const translate = useTranslate();
  const label = "font-mono text-[11px] tracking-[0.16em] opacity-50 uppercase";
  return (
    <footer className="mt-16 rounded-t-xl px-6 pt-12 pb-8 md:px-12" style={{ backgroundColor: DARK, color: CREAM }}>
      <div className="grid gap-8 pb-12 md:grid-cols-12 md:gap-12">
        <div className="flex flex-col gap-5 md:col-span-5">
          <img src="/landing-page/landing-inatrace-logo.png" alt={translate("public.texts.inaTrace")} className="h-12 w-fit md:h-14" />
          <p className="max-w-sm text-sm/relaxed opacity-70">{translate("public.texts.openSourceTraceability")}</p>
        </div>
        <nav aria-label={translate("public.titles.legal")} className="flex flex-col gap-4 md:col-span-3">
          <span className={label}>{translate("public.titles.legal")}</span>
          <ul className="flex flex-col gap-3 text-sm font-medium tracking-wide uppercase">
            {POLICIES.map(({ to, key }) => (
              <li key={to}>
                <Link to={to} className="opacity-80 transition-opacity hover:opacity-100">
                  {translate(key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-col gap-4 md:col-span-4 md:items-end">
          <span className={label}>{translate("public.titles.supportedBy")}</span>
          <ul className="flex flex-wrap gap-2 md:justify-end">
            {[
              ["/landing-page/bmz-logo.jpg", translate("public.texts.bmz")],
              ["/landing-page/giz-logo.jpg", translate("public.texts.giz")],
              ["/landing-page/ina-logo.jpg", translate("public.texts.ina")],
            ].map(([src, alt]) => (
              <li key={src} className="flex h-14 items-center rounded-xl bg-white px-3">
                <img src={src} alt={alt} className="h-10 w-auto" />
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="group mt-4 inline-flex h-11 w-fit items-center gap-3 rounded-full py-1 pr-1 pl-5 text-sm font-semibold text-neutral-950 transition hover:brightness-105 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#2A2A2A] focus-visible:outline-none"
            style={{ backgroundColor: LIME }}
          >
            {translate("public.buttons.backToTop")}
            <span className="flex size-9 items-center justify-center rounded-full bg-white transition-transform duration-300 group-hover:-translate-y-0.5">
              <ArrowUp className="size-4" aria-hidden />
            </span>
          </button>
        </div>
      </div>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f5fbda]/15 pt-8 text-xs font-medium tracking-wide opacity-50 uppercase">
          <span>
            © {new Date().getFullYear()} {translate("public.texts.inaTrace")}
          </span>
          <span>{translate("public.texts.openSource")}</span>
        </div>
      </div>
    </footer>
  );
}

/** Reading styles for long text: policy pages and blog articles. */
export const READING = cn(
  "text-[15px]/7 text-neutral-700 md:text-base/7",
  "[&_h3]:mt-10 [&_h3]:mb-3 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:tracking-tight [&_h3]:text-neutral-950",
  "[&_h4]:mt-8 [&_h4]:mb-2 [&_h4]:text-lg [&_h4]:font-semibold [&_h4]:text-neutral-950",
  "[&_h5]:mt-12 [&_h5]:mb-3 [&_h5]:scroll-mt-28 [&_h5]:text-xl [&_h5]:font-semibold [&_h5]:tracking-tight [&_h5]:text-neutral-950",
  "[&_h6]:mt-6 [&_h6]:mb-1.5 [&_h6]:font-semibold [&_h6]:text-neutral-900",
  "[&_p]:mb-4 [&_li]:mb-1.5 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-5",
  "[&_li::marker]:text-neutral-400 [&_strong]:font-semibold [&_strong]:text-neutral-900",
  "[&_a]:text-black [&_a]:underline [&_a]:decoration-black/30 [&_a]:underline-offset-4 hover:[&_a]:decoration-black",
  "[&_blockquote]:my-8 [&_blockquote]:border-l-2 [&_blockquote]:border-[#b9d175] [&_blockquote]:pl-5 [&_blockquote]:text-lg/8 [&_blockquote]:text-neutral-900",
  "[&_img]:my-6 [&_img]:rounded-xl [&_:is(h3,h4,h5):first-child]:mt-0"
);

/** Title band at the top of a public page: eyebrow, title and an optional line under it. */
export function PageHero({ eyebrow, title, lead, children }: { eyebrow: ReactNode; title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <section className={FRAME}>
      <div className="flex flex-col gap-5 border-b border-black/20 pt-12 pb-10 md:pt-16 md:pb-12">
        <p className="font-mono text-xs tracking-[0.14em] text-black/50 uppercase">{eyebrow}</p>
        <h1 className="max-w-4xl text-4xl font-normal tracking-tight text-balance text-black md:text-6xl/[1.05]">{title}</h1>
        {lead && <div className="max-w-3xl text-base/relaxed text-neutral-600 md:text-lg/relaxed">{lead}</div>}
        {children}
      </div>
    </section>
  );
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * A policy page: title band, then the text in a reading column with the other policies and the sections of this one
 * (its `h5` headings) in a sticky rail from `lg` up.
 */
export function PolicyPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  const translate = useTranslate();
  const locale = useGetLocale()();
  const [article, setArticle] = useState<HTMLElement | null>(null);
  const [sections, setSections] = useState<{ id: string; label: string }[]>([]);
  const [active, setActive] = useState<string>();

  useEffect(() => {
    if (!article) return;
    const headings = [...article.querySelectorAll("h5")];
    headings.forEach((h) => (h.id ||= slug(h.textContent ?? "")));
    setSections(headings.map((h) => ({ id: h.id, label: h.textContent ?? "" })));
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-112px 0px -65% 0px" }
    );
    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [article]);

  return (
    <>
      <PageHero eyebrow={translate("public.titles.legal")} title={title}>
        <p className="font-mono text-xs tracking-wider text-neutral-500 uppercase">
          {translate("public.texts.lastUpdated", {
            date: new Date(updated).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" }),
          })}
        </p>
        <nav aria-label={translate("public.titles.legal")} className="flex flex-wrap gap-2 pt-2 lg:hidden">
          {POLICIES.map(({ to, key }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  "shrink-0 rounded-full px-4 py-2 text-sm whitespace-nowrap ring-1 transition-colors ring-inset",
                  isActive ? "bg-neutral-900 text-white ring-neutral-900" : "bg-white text-neutral-700 ring-neutral-300 hover:ring-neutral-400"
                )
              }
            >
              {translate(key)}
            </NavLink>
          ))}
        </nav>
      </PageHero>
      <div className={cn(FRAME, "grid items-start gap-12 py-12 md:py-16 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] lg:gap-20")}>
        <aside className="sticky top-28 hidden max-h-[calc(100svh-8rem)] flex-col gap-8 overflow-y-auto pb-4 lg:flex">
          <nav aria-label={translate("public.titles.legal")} className="flex flex-col gap-3">
            <Eyebrow className="text-neutral-500">{translate("public.titles.legal")}</Eyebrow>
            <ul className="flex flex-col gap-0.5">
              {POLICIES.map(({ to, key }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    className={({ isActive }) =>
                      cn(
                        "block rounded-lg px-3 py-2 text-sm transition-colors",
                        isActive ? "bg-neutral-100 font-medium text-neutral-950" : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
                      )
                    }
                  >
                    {translate(key)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          {sections.length > 0 && (
            <nav aria-label={translate("public.titles.onThisPage")} className="flex flex-col gap-3">
              <Eyebrow className="text-neutral-500">{translate("public.titles.onThisPage")}</Eyebrow>
              <ul className="flex flex-col border-l border-neutral-200">
                {sections.map(({ id, label }) => (
                  <li key={id}>
                    <a
                      href={`#${id}`}
                      className={cn(
                        "-ml-px block border-l-2 py-1.5 pl-4 text-[13px]/snug transition-colors",
                        active === id
                          ? "border-black font-medium text-neutral-950"
                          : "border-transparent text-neutral-500 hover:border-neutral-300 hover:text-neutral-900"
                      )}
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </aside>
        <article ref={setArticle} className={cn(READING, "max-w-3xl")}>
          {children}
        </article>
      </div>
    </>
  );
}
