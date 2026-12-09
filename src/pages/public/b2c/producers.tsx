import { useTranslate } from "@refinedev/core";
import {
  ChevronLeft,
  ChevronRight,
  Factory,
  HeartHandshake,
  MapPin,
  Package,
  Sprout,
  UserRound,
  Users,
  Wind,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { ApiCompanyDocument, ApiGeoAddress, ApiProductOrigin } from "@/client/types.gen";
import { MapView } from "@/components/app/map-view";
import { StoredImage } from "@/components/app/stored-image";
import { Carousel, type CarouselApi, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import { cn } from "@/lib/utils";
import { useB2c } from "./context";
import { B2cCard, B2cEmpty, B2cGrid, B2cMain, numbering, ProducerMark } from "./layout";
import { brandColors } from "./theme";

const youtubeEmbed = (link: string) => link.replace("youtu.be", "youtube.com/embed").replace("watch?v=", "embed/");

/** `producers` (B2cProducersComponent): the farmers, their organization, the origin and how it's produced. */
export function B2cProducers() {
  const translate = useTranslate();
  const { label, field, producerName, settings } = useB2c();
  const video = label.videoMeetTheFarmers?.link;
  const farmers = label.photosMeetTheFarmers ?? [];
  const records = label.productionRecords ?? [];

  const about = field("company.about");
  const manager = field("company.manager");
  const hq = field<ApiGeoAddress>("company.headquarters");
  const place = [hq?.city, hq?.state, hq?.country?.name].filter(Boolean).join(", ");

  const origin = field<ApiProductOrigin>("origin");
  const pins = (origin?.locations ?? []).filter((l) => l.latitude != null && l.longitude != null);
  const totalFarmers = pins.reduce((sum, l) => sum + (l.numberOfFarmers ?? 0), 0);

  const practices = [
    { key: "production", Icon: Factory, title: translate("b2c.titles.production"), text: field("process.production") },
    {
      key: "labour",
      Icon: HeartHandshake,
      title: translate("b2c.titles.socialResponsibility"),
      text: field("responsibility.laborPolicies"),
    },
    { key: "farming", Icon: Sprout, title: translate("b2c.fields.farmingPractices"), text: field("sustainability.production") },
    { key: "packaging", Icon: Package, title: translate("b2c.fields.packaging"), text: field("sustainability.packaging") },
    { key: "co2", Icon: Wind, title: translate("b2c.fields.co2Footprint"), text: field("sustainability.co2Footprint") },
  ].filter((p) => !!p.text);

  const hasOrganization = !!(about || manager || place || records.length);
  const nothing = !video && !farmers.length && !hasOrganization && !origin?.text && !pins.length && !practices.length;
  const hasOrigin = !!origin?.text || pins.length > 0;
  const next = numbering();
  // From `lg` up the video and the photos sit side by side; one without the other takes the row.
  const alone = (pair: unknown) => (pair ? undefined : "lg:col-span-2");

  return (
    <B2cMain title={translate("b2c.titles.meetTheFarmers")} lead={translate("b2c.descriptions.producers")}>
      <B2cGrid>
      {video && (
        <B2cCard title={translate("b2c.titles.meetTheFarmers")} index={next()} className={alone(farmers.length)}>
          <iframe
            src={youtubeEmbed(video)}
            title={translate("b2c.titles.meetTheFarmers")}
            className="aspect-video w-full rounded-xl bg-neutral-100"
            allowFullScreen
          />
        </B2cCard>
      )}
      {farmers.length > 0 && (
        <B2cCard title={translate("b2c.titles.theFarmers")} index={next()} className={alone(video)}>
          <Slides slides={farmers} />
        </B2cCard>
      )}

      {hasOrganization && (
        <B2cCard title={translate("b2c.titles.meetTheProducerOrganization")} index={next()} className="lg:col-span-2">
          <div className={cn("grid gap-6", (about || records.length > 0) && "lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] lg:gap-10")}>
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-4">
                <ProducerMark className="size-14 rounded-xl text-base" />
                <div className="flex min-w-0 flex-col">
                  <span className="text-base font-semibold text-neutral-900">{producerName}</span>
                  {place && (
                    <span className="flex items-center gap-1 text-sm text-neutral-500">
                      <MapPin className="size-3.5 shrink-0" aria-hidden />
                      {place}
                    </span>
                  )}
                </div>
              </div>
              {manager && (
                <p className="flex items-center gap-2 text-sm text-neutral-600">
                  <UserRound className="size-4 text-neutral-400" aria-hidden />
                  <span>
                    {translate("b2c.fields.manager")}: <span className="font-medium text-neutral-900">{manager}</span>
                  </span>
                </p>
              )}
            </div>
            {(about || records.length > 0) && (
              <div className="flex min-w-0 flex-col gap-4">
                {about && <p className="text-neutral-700">{about}</p>}
                {records.length > 0 && <Slides slides={records} records />}
              </div>
            )}
          </div>
        </B2cCard>
      )}

      {hasOrigin && (
        <B2cCard
          title={translate("b2c.fields.origin")}
          index={next()}
          className="lg:col-span-2"
          action={
            totalFarmers > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-2.5 py-1 text-xs font-medium text-brand">
                <Users className="size-3.5" aria-hidden />
                {translate("b2c.texts.farmersCount", { farmers: totalFarmers.toLocaleString() })}
              </span>
            )
          }
        >
          {/* From `lg` up: the text and places beside the map. */}
          <div className={cn("grid gap-4", pins.length > 0 && "lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-8")}>
            <div className="flex flex-col gap-4">
              {origin?.text && <p className="text-neutral-700">{origin.text}</p>}
              {pins.length > 0 && (
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                  {pins.map((l, i) => (
                    <li key={i} className="flex items-center justify-between gap-3 rounded-xl bg-neutral-50 px-4 py-3">
                      <span className="flex items-center gap-2 font-medium text-neutral-900">
                        <MapPin className="size-4 text-brand" aria-hidden />
                        {l.pinName || "-"}
                      </span>
                      {!!l.numberOfFarmers && (
                        <span className="text-sm text-neutral-500">
                          {translate("b2c.texts.farmersCount", { farmers: l.numberOfFarmers.toLocaleString() })}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {pins.length > 0 && (
              <MapView
                className="h-64 rounded-xl sm:h-80 lg:h-full lg:min-h-80"
                fitKey={pins.length}
                markers={pins.map((l, i) => ({
                  id: i,
                  lat: l.latitude!,
                  lng: l.longitude!,
                  color: brandColors(settings).primary,
                  popup: (
                    <span className="flex flex-col">
                      <strong>{l.pinName}</strong>
                      {l.numberOfFarmers ? translate("b2c.texts.farmersCount", { farmers: l.numberOfFarmers }) : null}
                    </span>
                  ),
                }))}
              />
            )}
          </div>
        </B2cCard>
      )}

      {practices.length > 0 && (
        <B2cCard title={translate("b2c.titles.howItIsMade")} index={next()} className="lg:col-span-2">
          <ul className="grid gap-3 sm:grid-cols-2">
            {practices.map(({ key, Icon, title, text }, i) => (
              <li
                key={key}
                className={cn(
                  "flex gap-3 rounded-xl border border-neutral-200 p-4",
                  practices.length % 2 === 1 && i === 0 && "sm:col-span-2"
                )}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="font-semibold text-neutral-900">{title}</h3>
                  <p className="text-neutral-600">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </B2cCard>
      )}

      {nothing && (
        <B2cCard className="lg:col-span-2">
          <B2cEmpty Icon={Users}>{translate("b2c.texts.noProducerInformationPublished")}</B2cEmpty>
        </B2cCard>
      )}
      </B2cGrid>
    </B2cMain>
  );
}

/** Swipeable photos of company documents with their captions (B2cCarouselComponent). */
function Slides({ slides, records }: { slides: ApiCompanyDocument[]; records?: boolean }) {
  const translate = useTranslate();
  const [api, setApi] = useState<CarouselApi>();
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!api) return;
    const onSelect = () => setIndex(api.selectedScrollSnap());
    onSelect();
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api]);
  const many = slides.length > 1;
  const arrow = "flex size-9 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-md ring-1 ring-black/5 transition hover:bg-white disabled:opacity-40";

  return (
    <Carousel setApi={setApi} opts={{ loop: many }} className="flex flex-col gap-3">
      <div className="relative">
        <CarouselContent>
          {slides.map((slide, i) => (
            <CarouselItem key={slide.document?.storageKey ?? i} className="flex flex-col gap-3">
              <div className="overflow-hidden rounded-xl bg-neutral-100">
                {slide.document?.storageKey && (
                  <StoredImage
                    storageKey={slide.document.storageKey}
                    size="MEDIUM"
                    isPublic
                    alt={slide.name ?? ""}
                    className="aspect-[4/3] w-full object-cover"
                  />
                )}
              </div>
              {(slide.name || slide.description || slide.quote) && (
                <div className="flex flex-col gap-1.5">
                  {!records && slide.name && <h3 className="font-semibold text-neutral-900">{slide.name}</h3>}
                  {slide.description && <p className="text-neutral-600">{slide.description}</p>}
                  {!records && slide.quote && (
                    <blockquote className="border-l-2 border-brand pl-3 text-neutral-700 italic">“{slide.quote}”</blockquote>
                  )}
                </div>
              )}
            </CarouselItem>
          ))}
        </CarouselContent>
        {many && (
          <div className="pointer-events-none absolute inset-x-3 top-0 flex aspect-[4/3] items-center justify-between">
            <button
              type="button"
              className={cn(arrow, "pointer-events-auto")}
              aria-label={translate("buttons.previous")}
              onClick={() => api?.scrollPrev()}
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              className={cn(arrow, "pointer-events-auto")}
              aria-label={translate("buttons.next")}
              onClick={() => api?.scrollNext()}
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        )}
      </div>
      {many && (
        <div className="flex justify-center gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`${i + 1} / ${slides.length}`}
              aria-current={i === index}
              onClick={() => api?.scrollTo(i)}
              className={cn("h-1.5 rounded-full transition-all", i === index ? "w-5 bg-brand" : "w-1.5 bg-neutral-300")}
            />
          ))}
        </div>
      )}
    </Carousel>
  );
}
