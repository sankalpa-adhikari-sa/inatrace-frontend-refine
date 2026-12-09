import { useTranslate } from "@refinedev/core";
import { BadgeCheck, Download } from "lucide-react";
import type { ReactNode } from "react";
import { documentUrl } from "@/lib/api";
import { saveBlob } from "@/lib/download";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useB2c } from "./context";
import { B2cCard, B2cEmpty, B2cGrid, B2cMain, Eyebrow, numbering } from "./layout";

const CERT_TYPES: Record<string, string> = {
  get EU_ORGANIC() { return t("b2c.texts.euOrganic"); },
  get RAINFOREST_ALLIANCE() { return t("b2c.texts.rainforestAlliance"); },
  get CARBON_NEUTRAL() { return t("b2c.texts.carbonNeutral"); },
  get FAIRTRADE() { return t("b2c.texts.fairtrade"); },
};

/** The SCA scale the meter shows, and its specialty threshold. */
const SCALE = { min: 60, max: 100, specialty: 80 };

/** Downloads a public document under its own name (works when the API is on another origin). */
async function downloadPublic(storageKey: string, name?: string) {
  const res = await fetch(documentUrl(storageKey, true)!);
  if (res.ok) saveBlob(await res.blob(), name || storageKey);
}

/** Renders a translated sentence with a marker placeholder replaced by `node`. */
function withNode(text: (marker: string) => string, node: ReactNode) {
  const marker = "\u0000";
  const [before, after = ""] = text(marker).split(marker);
  return (
    <>
      {before}
      {node}
      {after}
    </>
  );
}

/** `quality` (B2cQualityComponent) */
export function B2cQuality() {
  const translate = useTranslate();
  const { settings, qr, productName } = useB2c();
  const grade = qr.cuppingScore;
  const profiles = [
    { key: "flavour", title: translate("b2c.titles.flavorProfile"), value: qr.cuppingFlavour },
    { key: "roasting", title: translate("b2c.titles.roastingProfile"), value: qr.roastingProfile },
  ];
  const next = numbering();
  return (
    <B2cMain title={translate("b2c.titles.qualityAndCertificates")} lead={translate("b2c.descriptions.quality")}>
      {/* From `lg` up: the score over two columns with the two profiles stacked beside it, certificates below. */}
      <B2cGrid cols={settings.graphicQuality ? 3 : 2}>
      {settings.graphicQuality && (
        <B2cCard title={translate("b2c.titles.cuppingScore")} index={next()} className="lg:col-span-2 lg:row-span-2">
          {grade ? (
            <>
              <ScoreMeter grade={grade} />
              <p className="text-neutral-600">
                {withNode(
                  (marker) => translate("b2c.fields.theGraphicShowsTheQuality", { marker }),
                  <strong className="font-semibold text-neutral-900">{productName}</strong>
                )}
              </p>
            </>
          ) : (
            <B2cEmpty>{translate("b2c.texts.noCuppingScoreRecorded")}</B2cEmpty>
          )}
        </B2cCard>
      )}
        {profiles.map(({ key, title, value }) => (
          <B2cCard key={key} title={title} index={next()}>
            {value ? (
              <p className="text-neutral-700">{value}</p>
            ) : (
              <p className="text-neutral-400 italic">{translate("b2c.texts.notRecorded")}</p>
            )}
          </B2cCard>
        ))}
      <B2cCard title={translate("b2c.titles.certificates")} index={next()} className="lg:col-span-full">
        {qr.certificates?.length ? (
          <ul className={cn("grid gap-3 sm:grid-cols-2", qr.certificates.length > 2 && "lg:grid-cols-3")}>
            {qr.certificates.map((cert, i) => (
              <li key={cert.id ?? i} className="flex flex-col gap-3 rounded-xl border border-neutral-200 p-4">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                    <BadgeCheck className="size-5" aria-hidden />
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <h3 className="font-semibold text-neutral-900">{CERT_TYPES[cert.type ?? ""] ?? "-"}</h3>
                    {cert.validity && (
                      <p className="text-xs text-neutral-500">
                        {translate("b2c.texts.valid", { validity: cert.validity })}
                      </p>
                    )}
                  </div>
                </div>
                {cert.description && <p className="text-neutral-600">{cert.description}</p>}
                {cert.certificate?.storageKey && (
                  <button
                    type="button"
                    onClick={() => downloadPublic(cert.certificate!.storageKey!, cert.certificate!.name)}
                    className="inline-flex h-9 items-center gap-2 self-start rounded-full border border-neutral-200 px-4 text-sm font-medium text-neutral-700 transition hover:border-brand hover:text-brand focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <Download className="size-4" aria-hidden />
                    {translate("b2c.buttons.download")}
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <B2cEmpty>{translate("b2c.texts.noCertificatesForThisBatch")}</B2cEmpty>
        )}
      </B2cCard>
      </B2cGrid>
    </B2cMain>
  );
}

/** The cupping score as a figure and a meter on the SCA scale, with the 80-point specialty mark. */
function ScoreMeter({ grade }: { grade: number }) {
  const translate = useTranslate();
  const at = (v: number) => `${((Math.min(Math.max(v, SCALE.min), SCALE.max) - SCALE.min) / (SCALE.max - SCALE.min)) * 100}%`;
  const specialty = grade >= SCALE.specialty;
  return (
    <figure
      className="flex flex-col gap-4"
      role="img"
      aria-label={`${translate("b2c.texts.points", { grade })}; ${translate("b2c.fields.80PointsSpecialtyCoffee")}`}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="flex items-baseline gap-1.5">
          <span className="font-mono text-6xl font-medium tracking-tighter text-neutral-900">{grade}</span>
          <span className="font-mono text-sm text-neutral-500">/ {SCALE.max}</span>
        </p>
        {specialty && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-800">
            <BadgeCheck className="size-3.5" aria-hidden />
            <Eyebrow dot={false} className="text-[10px]">
              {translate("b2c.texts.specialtyGrade")}
            </Eyebrow>
          </span>
        )}
      </div>
      <div className="relative pt-1 pb-7" aria-hidden>
        <div className="h-3 overflow-hidden rounded-full bg-brand/15">
          <div className="h-full rounded-full bg-brand" style={{ width: at(grade) }} />
        </div>
        <div className="absolute top-0 bottom-5 w-px bg-neutral-900/60" style={{ left: at(SCALE.specialty) }} />
        <span
          className="absolute bottom-0 -translate-x-1/2 font-mono text-[10px] tracking-wider whitespace-nowrap text-neutral-500 uppercase"
          style={{ left: at(SCALE.specialty) }}
        >
          {translate("b2c.fields.80PointsSpecialtyCoffee")}
        </span>
        <span className="absolute bottom-0 left-0 font-mono text-[10px] text-neutral-400">{SCALE.min}</span>
        <span className="absolute right-0 bottom-0 font-mono text-[10px] text-neutral-400">{SCALE.max}</span>
      </div>
    </figure>
  );
}
