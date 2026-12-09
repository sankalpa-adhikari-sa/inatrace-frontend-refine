import { useTranslate } from "@refinedev/core";
import { HandCoins, TrendingUp } from "lucide-react";
import { RichHtml } from "@/components/app/rich-html";
import { cn } from "@/lib/utils";
import { useB2c } from "./context";
import { farmGatePrices, formatPrice, priceSummary } from "./fair-prices-math";
import { B2cCard, B2cEmpty, B2cGrid, B2cMain, numbering, PROSE } from "./layout";

export function B2cFairPrices() {
  const translate = useTranslate();
  const { settings: s, qr, field, productName } = useB2c();
  const producerMode = s.graphicPriceToProducer;
  const prices = priceSummary(s, qr);

  const { world, fair, product } = prices.producer ?? { world: 0, fair: 0, product: 0 };
  // No price on the batch or the label means "not recorded", not "paid nothing".
  const producerPriceKnown = !!prices.producer?.known;
  const money = (v: number) => formatPrice(v, producerMode);
  const unit = {
    PER_CONTAINER: translate("b2c.fields.perContainer"),
    PER_KG: translate("b2c.fields.perKg"),
    PERCENT_VALUE: translate("b2c.fields.value"),
  }[producerMode as string];
  const vsWorld = prices.producer?.vsWorld ?? null;

  const farmGate = farmGatePrices(s, qr);
  const farmGateKnown = !!prices.farmGate?.known;
  const vsAverage = prices.farmGate?.vsAverage ?? null;
  const incomeTitle = `${translate("b2c.titles.increaseOfFarmersIncomeThrough")} ${productName}`;

  const showProducer = !!prices.producer;
  const showFarmGate = !!prices.farmGate;
  const next = numbering();
  // Side by side from `lg` up; a card on its own takes the whole row.
  const span = showProducer && showFarmGate ? undefined : "lg:col-span-2";

  return (
    <B2cMain title={translate("b2c.titles.fairPrices")} lead={translate("b2c.descriptions.fairPrices")}>
      <B2cGrid>
      {showProducer && (
        <B2cCard title={translate("b2c.titles.pricePaidToProducers")} index={next()} className={span}>
          <p className="text-neutral-600">
            {qr.orderId
              ? translate("b2c.texts.yourCoffeePackageIsPart", { orderId: qr.orderId, unit })
              : translate("b2c.texts.belowYouCanSeeHow", { unit })}
          </p>
          {vsWorld != null && (
            <Headline
              value={money(product)}
              unit={unit}
              label={productName}
              delta={vsWorld}
              deltaLabel={translate("b2c.texts.vsWorldMarketPrice")}
            />
          )}
          <Bars
            rows={[
              { key: "world", label: translate("b2c.fields.worldMarketPriceForArabica"), value: world, text: money(world) },
              { key: "fair", label: translate("b2c.fields.fairtradePrice"), value: fair, text: money(fair) },
              {
                key: "product",
                label: productName,
                value: producerPriceKnown ? product : null,
                text: producerPriceKnown ? money(product) : translate("b2c.texts.notRecorded"),
                highlight: true,
              },
            ]}
          />
          <RichHtml html={field("comparisonOfPrice.description")} className={PROSE} />
        </B2cCard>
      )}
      {showFarmGate && (
        <B2cCard title={incomeTitle} index={next()} className={span}>
          {vsAverage != null && (
            <Headline
              value={farmGate.increase}
              label={translate("b2c.fields.pricePaidIfSoldAs", { productName })}
              delta={vsAverage}
              deltaLabel={translate("b2c.texts.vsRegionalAverage")}
            />
          )}
          <Bars
            rows={[
              {
                key: "average",
                label: translate("b2c.fields.averagePricePaidIfNot", { productName }),
                value: 100,
                text: `$${farmGate.average}`,
              },
              {
                key: "product",
                label: translate("b2c.fields.pricePaidIfSoldAs", { productName }),
                value: farmGateKnown ? Math.max(farmGate.total, 0) : null,
                text: farmGateKnown ? farmGate.increase : translate("b2c.texts.notRecorded"),
                highlight: true,
              },
            ]}
          />
          <RichHtml html={field("settings.incomeIncreaseDescription")} className={PROSE} />
        </B2cCard>
      )}
      {!showProducer && !showFarmGate && (
        <B2cCard className={span}>
          <B2cEmpty Icon={HandCoins}>{translate("b2c.texts.noPriceInformationPublished")}</B2cEmpty>
        </B2cCard>
      )}
      </B2cGrid>
    </B2cMain>
  );
}

/** The one number the card is about, with how it compares. */
function Headline({
  value,
  unit,
  label,
  delta,
  deltaLabel,
}: {
  value: string;
  unit?: string;
  label: string;
  delta: number;
  deltaLabel: string;
}) {
  const up = delta >= 0;
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl bg-neutral-50 px-4 py-4">
      <div className="flex flex-col gap-1">
        <span className="font-mono text-[11px] tracking-[0.16em] text-neutral-500 uppercase">{label}</span>
        <span className="flex items-baseline gap-1.5">
          <span className="font-mono text-4xl font-medium tracking-tight text-neutral-900">{value}</span>
          {unit && <span className="text-sm text-neutral-500">{unit}</span>}
        </span>
      </div>
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
          up ? "bg-emerald-50 text-emerald-800" : "bg-neutral-100 text-neutral-700"
        )}
      >
        {up && <TrendingUp className="size-3.5" aria-hidden />}
        {`${up ? "+" : ""}${delta}% ${deltaLabel}`}
      </span>
    </div>
  );
}

type Row = { key: string; label: string; value: number | null; text: string; highlight?: boolean };

/**
 * Horizontal bars from one baseline, each named above and valued at its tip. The batch's own price is in the brand
 * colour and the references are grey, so no legend is needed.
 */
function Bars({ rows }: { rows: Row[] }) {
  const max = Math.max(...rows.map((r) => r.value ?? 0), 1);
  return (
    <figure role="img" aria-label={rows.map((r) => `${r.label}: ${r.text}`).join(", ")}>
      <ul className="flex flex-col gap-4" aria-hidden>
        {rows.map((r) => (
          <li key={r.key} className="flex flex-col gap-1.5" title={`${r.label}: ${r.text}`}>
            <span className={cn("text-sm", r.highlight ? "font-medium text-neutral-900" : "text-neutral-600")}>
              {r.label}
            </span>
            <span className="flex h-6 items-center gap-2 border-l border-neutral-300">
              {r.value != null && (
                <span
                  className={cn("h-5 rounded-r-[4px] transition-[width]", r.highlight ? "bg-brand" : "bg-neutral-300")}
                  style={{ width: `max(2px, ${(r.value / max) * 78}%)` }}
                />
              )}
              <span
                className={cn(
                  "text-sm whitespace-nowrap",
                  r.value == null ? "pl-1 text-neutral-400 italic" : "font-mono font-medium text-neutral-900"
                )}
              >
                {r.text}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
