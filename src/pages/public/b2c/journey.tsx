import { useTranslate } from "@refinedev/core";
import { CircleDot, Leaf, type LucideIcon, MapPin, QrCode, Ship, Warehouse } from "lucide-react";
import { useRef, useState } from "react";
import type { ApiHistoryTimelineItem } from "@/client/types.gen";
import { MapView } from "@/components/app/map-view";
import { cn } from "@/lib/utils";
import { useB2c } from "./context";
import { B2cCard, B2cEmpty, B2cMain, Figure, formatDate } from "./layout";
import { brandColors } from "./theme";

const ICONS: Record<string, LucideIcon> = {
  SHIP: Ship,
  LEAF: Leaf,
  WAREHOUSE: Warehouse,
  QRCODE: QrCode,
  OTHER: CircleDot,
};
const iconFor = (item: ApiHistoryTimelineItem) =>
  (item.iconType ? ICONS[item.iconType] : item.type === "TRANSFER" ? Ship : Leaf) ?? Leaf;
const located = (i: ApiHistoryTimelineItem) => i.latitude != null && i.longitude != null;
const DAY = 24 * 60 * 60 * 1000;

/** `journey` (B2cJourneyComponent): key figures, the history timeline and the route map. */
export function B2cJourney() {
  const translate = useTranslate();
  const { field, steps, producerName, settings } = useB2c();
  const colors = brandColors(settings);
  const [focus, setFocus] = useState<{ key: number; points: { lat: number; lng: number }[]; maxZoom: number }>();
  const mapRef = useRef<HTMLDivElement>(null);

  const route = (field<{ latitude?: number; longitude?: number }[]>("journeyMarkers") ?? []).map((m) => ({
    lat: Number(m.latitude),
    lng: Number(m.longitude),
  }));
  const markers = [
    ...route.filter((_, i) => i % 2 === 0).map((p, i) => ({ id: `route-${i}`, ...p, color: colors.primary })),
    ...steps.filter(located).map((i, n) => ({
      id: `step-${n}`,
      lat: i.latitude!,
      lng: i.longitude!,
      color: colors.secondary,
      popup: (
        <span className="flex flex-col">
          <strong>{i.name}</strong>
          {i.location}
        </span>
      ),
    })),
  ];
  const hasMap = route.length > 0 || markers.length > 0;

  const dates = steps.map((s) => (s.date ? Date.parse(s.date) : Number.NaN)).filter(Number.isFinite);
  const days = dates.length > 1 ? Math.round((Math.max(...dates) - Math.min(...dates)) / DAY) : null;
  const places = new Set(steps.map((s) => s.location).filter(Boolean)).size;
  const figures = [
    { key: "steps", label: translate("b2c.fields.processingSteps"), value: steps.length },
    { key: "places", label: translate("b2c.fields.locations"), value: places },
    days != null && { key: "days", label: translate("b2c.fields.daysOfProcessing"), value: days },
  ].filter((f) => !!f);

  const show = (item: ApiHistoryTimelineItem, i: number) => {
    if (!located(item)) return;
    setFocus({ key: Date.now() + i, points: [{ lat: item.latitude!, lng: item.longitude! }], maxZoom: 14 });
    const box = mapRef.current?.getBoundingClientRect();
    if (box && (box.bottom < 64 || box.top > window.innerHeight)) mapRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <B2cMain title={translate("b2c.titles.productJourney")} lead={translate("b2c.descriptions.journey")}>
      {steps.length > 0 && (
        <B2cCard>
          <dl className="grid grid-cols-3 gap-4 sm:gap-6">
            {figures.map(({ key, label, value }) => (
              <Figure key={key} label={label} value={value} className="border-t-0 pt-0" />
            ))}
          </dl>
        </B2cCard>
      )}
      <div className={cn("grid items-start gap-4 md:gap-6", hasMap && "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]")}>
        <B2cCard className={cn(hasMap && "order-2 lg:order-1")}>
          <ol className="flex flex-col">
            <Step
              Icon={QrCode}
              accent
              date={formatDate()}
              title={translate("b2c.texts.yourScan")}
              detail={translate("b2c.texts.youAreHere")}
            />
            {steps.map((item, i) => (
              <Step
                key={i}
                Icon={iconFor(item)}
                date={item.date ? formatDate(item.date) : undefined}
                title={item.name ?? ""}
                badge={
                  item.step && item.steps
                    ? translate("b2c.texts.stepOf", { step: item.step, steps: item.steps })
                    : undefined
                }
                detail={item.location}
                onClick={located(item) ? () => show(item, i) : undefined}
                showOnMap={translate("b2c.buttons.showOnMap")}
              />
            ))}
            {steps.length > 0 && (
              <Step
                Icon={Leaf}
                last
                title={translate("b2c.texts.harvesting")}
                detail={translate("b2c.texts.farmersFrom", { producer: producerName })}
              />
            )}
          </ol>
          {steps.length === 0 && <B2cEmpty Icon={QrCode}>{translate("b2c.texts.scanTheQrCodeOn")}</B2cEmpty>}
        </B2cCard>
        {hasMap && (
          <div
            ref={mapRef}
            className="order-1 overflow-hidden rounded-2xl border border-neutral-200/80 bg-white p-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.08)] lg:sticky lg:top-32 lg:order-2"
          >
            <MapView
              className="h-72 rounded-xl border-0 sm:h-96 lg:h-[calc(100svh-11rem)] lg:max-h-[640px]"
              fitKey={route.length + markers.length}
              focus={focus}
              lines={[{ id: "route", points: route, dashed: true, color: colors.primary }]}
              markers={markers}
            />
          </div>
        )}
      </div>
    </B2cMain>
  );
}

function Step({
  Icon,
  date,
  title,
  badge,
  detail,
  accent,
  last,
  onClick,
  showOnMap,
}: {
  Icon: LucideIcon;
  date?: string;
  title: string;
  badge?: string;
  detail?: string;
  accent?: boolean;
  last?: boolean;
  onClick?: () => void;
  showOnMap?: string;
}) {
  const body = (
    <>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-semibold text-neutral-900">{title}</span>
        {badge && (
          <span className="rounded-full bg-neutral-100 px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] text-neutral-600 uppercase">
            {badge}
          </span>
        )}
      </span>
      {detail && (
        <span className="flex items-center gap-1 text-sm text-neutral-500">
          {onClick && <MapPin className="size-3.5 shrink-0" aria-hidden />}
          {detail}
        </span>
      )}
    </>
  );
  return (
    <li className="relative flex gap-4">
      <div className="flex flex-col items-center">
        <span
          className={cn(
            "z-10 flex size-10 shrink-0 items-center justify-center rounded-full ring-4 ring-white",
            accent ? "bg-brand-accent text-brand-accent-foreground" : "bg-brand text-brand-foreground"
          )}
        >
          <Icon className="size-[18px]" aria-hidden />
        </span>
        {!last && <span className="w-px flex-1 bg-neutral-200" aria-hidden />}
      </div>
      <div className={cn("flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5", !last && "pb-6")}>
        {date && <time className="font-mono text-[11px] tracking-[0.12em] text-neutral-400 uppercase">{date}</time>}
        {onClick ? (
          <button
            type="button"
            onClick={onClick}
            title={showOnMap}
            className="-mx-2 flex flex-col gap-0.5 rounded-lg px-2 py-1 text-left transition hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-brand"
          >
            {body}
          </button>
        ) : (
          <div className="flex flex-col gap-0.5 py-1">{body}</div>
        )}
      </div>
    </li>
  );
}
