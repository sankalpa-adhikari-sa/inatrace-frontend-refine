import "@fontsource-variable/sometype-mono";
import {
  ArrowDown,
  Check,
  Coins,
  type LucideIcon,
  QrCode,
  Ship,
  Sprout,
  Store,
  Warehouse,
} from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";
import { env } from "@/lib/env";
import { logPublicRequest } from "@/lib/http";
import { changeLocale, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { CREAM, DARK, FRAME, LIME, PillLink } from "./layout";
import { useTranslate } from "@refinedev/core";

const READ_MORE = "https://www.nachhaltige-agrarlieferketten.org/en/in-practice/inatrace/";
/** The neutral of the panels under the feature cards. */
const PANEL = "#f2f2ee";

/** A grey skeleton line inside the illustrations: they show shape, never words. */
function Bar({ className, style }: { className?: string; style?: CSSProperties }) {
  return <span className={cn("block h-2 rounded-full bg-current opacity-15", className)} style={style} />;
}

/** Feature 1: a batch moving along the chain, the first steps done in lime. */
function TraceArt() {
  const steps: LucideIcon[] = [Sprout, Warehouse, Ship, Store];
  return (
    <div className="flex w-full flex-col gap-6 text-neutral-950">
      <div className="relative flex items-center justify-between">
        <span className="absolute inset-x-5 top-1/2 h-px -translate-y-1/2 border-t-2 border-dashed border-neutral-300" />
        <span className="absolute top-1/2 left-5 h-0.5 w-[calc(66%-1.25rem)] -translate-y-1/2" style={{ backgroundColor: LIME }} />
        {steps.map((Icon, i) => (
          <span
            key={i}
            className={cn("relative flex size-10 items-center justify-center rounded-full ring-4", i < 3 ? "text-neutral-950" : "bg-white text-neutral-400")}
            style={{ backgroundColor: i < 3 ? LIME : undefined, ["--tw-ring-color" as string]: PANEL }}
          >
            <Icon className="size-4.5" strokeWidth={1.75} />
          </span>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-3">
        {steps.map((_, i) => (
          <div key={i} className="flex flex-col gap-1.5">
            <Bar className="w-full" />
            <Bar className="w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Feature 2: payments per farmer, one of them highlighted. */
function PayArt() {
  const heights = [45, 70, 55, 92, 62, 38];
  return (
    <div className="relative flex w-full items-end gap-2.5 text-neutral-950">
      {heights.map((h, i) => (
        <span
          key={i}
          className="flex-1 rounded-t-md"
          style={{ height: `${h * 1.3}px`, backgroundColor: i === 3 ? LIME : "rgb(10 10 10 / 0.1)" }}
        />
      ))}
      <span className="absolute -top-2 right-0 flex size-10 items-center justify-center rounded-full" style={{ backgroundColor: DARK, color: LIME }}>
        <Coins className="size-4.5" strokeWidth={1.75} />
      </span>
    </div>
  );
}

/** Feature 3: a phone opening the product page from the QR code. */
function QrArt() {
  return (
    <div className="flex w-full items-end justify-center gap-5 text-neutral-950">
      <span className="flex size-20 items-center justify-center rounded-2xl bg-white shadow-sm">
        <QrCode className="size-12" strokeWidth={1.25} />
      </span>
      <span className="flex h-40 w-28 flex-col gap-2 overflow-hidden rounded-[1.4rem] border-[5px] border-neutral-950 bg-white pb-3">
        <span className="h-12 shrink-0" style={{ backgroundColor: LIME }} />
        <Bar className="mx-3 w-3/4" />
        <Bar className="mx-3 w-1/2" />
        <span className="mx-3 mt-auto grid grid-cols-2 gap-1.5">
          <span className="h-6 rounded-md bg-neutral-950/10" />
          <span className="h-6 rounded-md bg-neutral-950/10" />
        </span>
      </span>
    </div>
  );
}

/** What INATrace does: a coloured header card over a light panel, like Blueberry's paired cards. */
const FEATURES: { header: CSSProperties; Art: () => ReactNode; readonly title: string; readonly text: string }[] = [
  {
    header: { backgroundColor: LIME, color: "#0a0a0a" },
    Art: TraceArt,
    get title() { return t("public.titles.traceEveryBatch"); },
    get text() { return t("public.texts.followEachDeliveryFrom"); },
  },
  {
    header: { backgroundColor: DARK, color: CREAM },
    Art: PayArt,
    get title() { return t("public.titles.payFarmersFairly"); },
    get text() { return t("public.texts.recordWhatEachFarmerIs"); },
  },
  {
    header: { backgroundColor: CREAM, color: "#0a0a0a" },
    Art: QrArt,
    get title() { return t("public.titles.tellTheProductsStory"); },
    get text() { return t("public.texts.aQrCodeOnThePack"); },
  },
];

const CHECKS = [
  { get text() { return t("public.texts.farmerProfilesDeliveriesProcessing"); } },
  { get text() { return t("public.texts.plotMapsAndGeodata"); } },
  { get text() { return t("public.texts.qrCodesThatOpenAProductPage"); } },
  { get text() { return t("public.texts.inFourLanguages"); } },
];

/** The strip that opens every landing section, as on Blueberry Labs' pitch pages: a rule, the eyebrow and "01 / 02". */
function SectionHead({ index, total, eyebrow, title, lead, dark }: {
  index: number;
  total: number;
  eyebrow: string;
  title: string;
  lead?: string;
  dark?: boolean;
}) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <>
      <div
        className={cn(
          "mb-8 flex items-center justify-between border-t pt-4 font-mono text-[10px] tracking-widest uppercase md:text-xs",
          dark ? "border-[#f5fbda]/15 text-[#f5fbda]/60" : "border-black/10 text-black/60",
        )}
      >
        <span className="inline-flex items-center gap-2">
          <span className="size-2 rounded-full" style={{ backgroundColor: LIME }} aria-hidden />
          {eyebrow}
        </span>
        <span>
          {pad(index)} / {pad(total)}
        </span>
      </div>
      <header className="mb-10 flex flex-col gap-3">
        <h2 className="text-3xl tracking-wide md:text-6xl">{title}</h2>
        {lead && <p className={cn("text-sm/relaxed md:text-base/relaxed lg:max-w-2xl", dark ? "opacity-70" : "text-black/80")}>{lead}</p>}
      </header>
    </>
  );
}

/** `/` (LandingPageComponent) */
export function LandingPage() {
  const translate = useTranslate();
  useEffect(() => logPublicRequest("LANDING_PAGE"), []);
  const [first = "", second = "", third = ""] = translate("public.titles.traceableFromFarmToShelf").split("\n");
  const label = "font-mono text-[10px] tracking-widest uppercase md:text-xs";

  return (
    <>
      {/* Cover: the network picture under a dark veil, a staggered headline, what INATrace is, then facts and the link. */}
      <section className="relative overflow-hidden" style={{ backgroundColor: DARK, color: CREAM }}>
        <img src="/landing-page/landing-background.jpg" alt="" className="absolute inset-0 size-full object-cover" aria-hidden />
        <div className="absolute inset-0 bg-black/60" aria-hidden />
        <div className={cn(FRAME, "relative flex min-h-svh flex-col justify-between gap-12 pt-32 pb-12")}>
          <div className="flex flex-col gap-8">
            <p className={cn(label, "inline-flex items-center gap-2 opacity-80")}>
              <span className="size-2 rounded-full" style={{ backgroundColor: LIME }} aria-hidden />
              {translate("public.texts.openSource")} · {translate("public.texts.inaTrace")}
            </p>
            <h1 className="flex flex-col text-5xl leading-none font-light tracking-tighter sm:text-7xl md:text-8xl lg:text-9xl">
              <span className="sr-only">{translate("public.titles.inaTraceMakeAgriculturalSupplyChains")}</span>
              <span aria-hidden>{first}</span>
              <span aria-hidden className="ml-[8%] md:ml-[12%]">
                {second}
              </span>
              <span aria-hidden className="ml-[16%] md:ml-[24%]" style={{ color: LIME }}>
                {third}
              </span>
            </h1>
            <p className="max-w-xl text-base/relaxed font-light md:text-lg/relaxed">{translate("public.texts.inaTraceIsAnOpenSource")}</p>
          </div>
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <dl className={cn(label, "grid grid-cols-2 gap-4 lg:col-span-5")}>
              {[
                [translate("public.fields.origin"), "GIZ · BMZ"],
                [translate("public.fields.languages"), "EN · DE · ES · RW"],
              ].map(([term, value]) => (
                <div key={term} className="flex flex-col gap-1">
                  <dt className="opacity-50">{term}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex items-center justify-between gap-6 lg:col-span-7 lg:justify-end lg:gap-10">
              <span className={cn(label, "inline-flex items-center gap-2 opacity-70")}>
                <ArrowDown className="size-4 animate-bounce" aria-hidden />
                {translate("public.buttons.scroll")}
              </span>
              <PillLink href={READ_MORE} tone="glass">
                {translate("public.buttons.readMore")}
              </PillLink>
            </div>
          </div>
        </div>
      </section>

      <div className="pb-8">
        {/* 01: what INATrace does, a coloured header card (number, title) over a light panel (picture, text). */}
        <section className={cn(FRAME, "mt-24")}>
          <SectionHead
            index={1}
            total={2}
            eyebrow={translate("public.titles.aboutInaTrace")}
            title={translate("public.titles.whatInaTraceDoes")}
            lead={translate("public.texts.oneOpenSourceSystemFor")}
          />
          <ul className="grid gap-4 lg:grid-cols-3">
            {FEATURES.map(({ header, Art, title, text }, i) => (
              <li key={i} className="flex flex-col gap-4">
                <div className="flex items-center gap-3 rounded-2xl px-6 py-8" style={header}>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-current text-lg">{i + 1}</span>
                  <h3 className="text-xl font-semibold lg:text-2xl">{title}</h3>
                </div>
                <div className="flex flex-1 flex-col gap-6 rounded-2xl p-6" style={{ backgroundColor: PANEL }}>
                  <div className="flex min-h-44 items-center" aria-hidden>
                    <Art />
                  </div>
                  <p className="text-sm/relaxed text-black/70 md:text-base/relaxed">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* 02: a dark panel, as on the pitch pages: the headline, the facts and what is in the box. */}
        <section className="mx-4 mt-24 rounded-2xl px-6 py-12 md:px-12 md:py-16" style={{ backgroundColor: DARK, color: CREAM }}>
          <SectionHead
            dark
            index={2}
            total={2}
            eyebrow={translate("public.texts.openSource")}
            title={translate("public.titles.fromTheFarmToTheConsumer")}
            lead={translate("public.texts.openSourceTraceability")}
          />
          <div className="grid gap-12 lg:grid-cols-12">
            <dl className="grid grid-cols-2 gap-4 self-start lg:col-span-5">
              {[
                [translate("public.fields.origin"), "GIZ · BMZ"],
                [translate("public.fields.languages"), "4"],
              ].map(([term, value]) => (
                <div key={term} className="flex flex-col-reverse gap-1 border-t border-[#f5fbda]/15 pt-4">
                  <dt className="font-mono text-[10px] tracking-widest uppercase opacity-60 md:text-xs">{term}</dt>
                  <dd className="font-mono text-3xl font-medium tracking-tight md:text-4xl">{value}</dd>
                </div>
              ))}
            </dl>
            <ul className="flex flex-col lg:col-span-7">
              {CHECKS.map(({ text }, i) => (
                <li key={i} className="flex items-baseline gap-4 border-t border-[#f5fbda]/15 py-4 md:py-5">
                  <span className="font-mono text-sm opacity-50">{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex-1 text-lg md:text-xl">{text}</span>
                  <Check className="size-5 shrink-0 self-center" style={{ color: LIME }} aria-hidden />
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}

/** `/app-version` (VersionComponent) */
export function AppVersionPage() {
  const translate = useTranslate();
  return (
    <div className="flex min-h-svh items-center justify-center bg-neutral-50 p-4">
      <div className="flex w-full max-w-sm flex-col gap-1 rounded-2xl bg-white p-6 font-mono text-sm text-neutral-700 ring-1 ring-neutral-200">
        <p>{translate("public.texts.appVersion", { version: env.version })}</p>
        <p>{translate("public.texts.environment", { environmentName: env.environmentName })}</p>
      </div>
    </div>
  );
}


export function QrRedirect() {
  const { uuid = "", qrTag = "EMPTY" } = useParams();
  useEffect(() => logPublicRequest("VISIT_QR", uuid), [uuid]);
  return <Navigate to={`/p-cd/${uuid}/${qrTag}`} replace />;
}


export function LocalePrefixRedirect({ locale }: { locale: string }) {
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    const rest = pathname.slice(locale.length + 1) || "/";
    void changeLocale(locale).then(() => navigate(rest + search + hash, { replace: true }));
  }, [locale, pathname, search, hash, navigate]);
  return null;
}
