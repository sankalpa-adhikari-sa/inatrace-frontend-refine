import { useTranslate } from "@refinedev/core";
import { Link } from "react-router";
import type { ApiDocument, ApiGeoAddress, ApiProductOrigin } from "@/client/types.gen";
import { documentUrl } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useB2c } from "./context";
import { chapterNumber, Eyebrow, Figure, PAGE, PillLink, ScanBadge, useB2cTabs } from "./layout";

/** Index (B2cIntroComponent): the product, a few key figures and the chapters of its story. */
export function B2cIntro() {
  const translate = useTranslate();
  const { settings, productName, producerName, base, field, steps, productFont } = useB2c();
  const tabs = useB2cTabs();
  const background = settings.landingPageBackgroundImage?.storageKey;
  const image = settings.landingPageImage?.storageKey ?? field<ApiDocument>("photo")?.storageKey;
  const description = field("description");

  const origin = field<ApiProductOrigin>("origin");
  const farmers = (origin?.locations ?? []).reduce((sum, l) => sum + (l.numberOfFarmers ?? 0), 0);
  const hq = field<ApiGeoAddress>("company.headquarters");
  const place = [hq?.city, hq?.country?.name].filter(Boolean).join(", ");
  const facts = [
    place && { key: "origin", label: translate("b2c.fields.origin"), value: place },
    farmers > 0 && { key: "farmers", label: translate("b2c.fields.farmers"), value: farmers.toLocaleString() },
    steps.length > 0 && { key: "steps", label: translate("b2c.fields.processingSteps"), value: String(steps.length) },
  ].filter((f) => !!f);

  return (
    <div className="flex flex-1 flex-col">
      <section
        className={cn("relative overflow-hidden bg-brand-surface bg-cover bg-center", background && "text-white")}
        style={background ? { backgroundImage: `url(${documentUrl(background, true)})` } : undefined}
      >
        {background && <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/30 to-black/10" aria-hidden />}
        <div
          className={cn(
            PAGE,
            "relative grid items-end gap-10 pt-8 pb-12 md:pt-10 md:pb-20",
            image && "md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]"
          )}
        >
          <div className="flex flex-col gap-6 md:col-span-full">
            <div
              className={cn(
                "flex flex-wrap items-center justify-between gap-3 border-t pt-3",
                background ? "border-white/25 text-white/75" : "border-neutral-900/10 text-neutral-600"
              )}
            >
              {producerName && (
                <Eyebrow className={background ? undefined : "[&>span:first-child]:text-brand"}>{producerName}</Eyebrow>
              )}
              <ScanBadge />
            </div>
          </div>
          <div className="flex flex-col gap-6">
            <h1
              className={cn(
                "text-5xl font-normal tracking-tight text-balance md:text-7xl/[1.02]",
                background ? "text-white" : "text-brand-title"
              )}
              style={productFont}
            >
              {productName}
            </h1>
            {description && (
              <p className={cn("max-w-xl text-base/relaxed md:text-lg/relaxed", background ? "text-white/85" : "text-brand-text/80")}>
                {description}
              </p>
            )}
            <div className="pt-2">
              <PillLink to={`${base}/journey`}>{translate("b2c.buttons.discoverTheJourney")}</PillLink>
            </div>
          </div>
          {image && (
            <div className="relative mx-auto w-full max-w-md">
              <img
                src={documentUrl(image, true)}
                alt={productName}
                className="aspect-square w-full rounded-3xl bg-white object-contain p-6 shadow-xl ring-1 ring-black/5"
              />
            </div>
          )}
        </div>
      </section>

      <div className={cn(PAGE, "flex flex-col gap-14 py-12 md:py-16")}>
        {facts.length > 0 && (
          <dl className={cn("grid gap-x-4 gap-y-6 sm:gap-x-6", facts.length > 1 && "grid-cols-2", facts.length > 2 && "lg:grid-cols-3")}>
            {facts.map(({ key, label, value }, i) => (
              <Figure
                key={key}
                label={label}
                value={value}
                // An odd count leaves the first (the origin, the longest) the full row on phones.
                className={cn("b2c-reveal", facts.length % 2 === 1 && i === 0 && "col-span-2 lg:col-span-1")}
              />
            ))}
          </dl>
        )}

        <section className="flex flex-col gap-6">
          <div className="border-t border-neutral-200 pt-3 text-neutral-500">
            <Eyebrow className="[&>span:first-child]:text-brand">{translate("b2c.titles.exploreThisProduct")}</Eyebrow>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tabs.map(({ key, label, description: text }, i) => (
              <li key={key} className="b2c-reveal">
                <Link
                  to={`${base}/${key}`}
                  className="group flex h-full flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-6 transition-colors hover:border-neutral-900 hover:bg-neutral-900 focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <span className="font-mono text-4xl font-medium tracking-tight text-neutral-300 transition-colors group-hover:text-brand-accent">
                    {chapterNumber(i)}
                  </span>
                  <span className="text-xl font-medium tracking-tight text-neutral-900 transition-colors group-hover:text-white">
                    {label}
                  </span>
                  <span className="text-sm/relaxed text-neutral-500 transition-colors group-hover:text-white/70">{text}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
