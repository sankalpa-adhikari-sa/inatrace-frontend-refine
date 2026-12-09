import type { ApiProductLabelValuesExtended, ApiQrTagPublic } from "@/client/types.gen";
import { ep } from "@/lib/endpoints";
import { type ApiMock, ok } from "./api-mock";
import { expect, test } from "./fixtures";

/**
 * The public product page a QR code opens (`/p-cd/<label uuid>/<qr tag>/…`): navigation on desktop and phones,
 * the batch journey, prices the batch doesn't have, and sending feedback.
 */
const UUID = "label-uuid";
const TAG = "qr-tag";
const PRODUCT = "Hill Coffee";

const label: ApiProductLabelValuesExtended = {
  uuid: UUID,
  fields: [
    { name: "name", value: PRODUCT },
    { name: "description", value: "Washed arabica from the hills." },
    { name: "company.name", value: "Hill Co-op" },
    { name: "company.email", value: "info@hill.test" },
  ],
  businessToCustomerSettings: {
    primaryColor: "#5B2C1A",
    secondaryColor: "#C8813A",
    tabFairPrices: true,
    tabQuality: true,
    tabFeedback: true,
    // Producers off: its tab must not appear.
    tabProducers: false,
    graphicPriceToProducer: "PER_KG",
    graphicQuality: true,
    worldMarket: 4.2,
    fairTrade: 4.2,
  },
};

const qr: ApiQrTagPublic = {
  qrTag: TAG,
  producerName: "Hill Co-op",
  historyTimeline: {
    items: [
      { type: "FINAL_PROCESSING", name: "Export bagging", date: "2026-12-02", location: "Green Warehouse", latitude: -2.6, longitude: 29.74 },
      { type: "PROCESSING", name: "Drying", date: "2026-11-08", location: "Drying Beds", step: 1, steps: 2 },
      // Deliveries have no type; the page shows them once as "Harvesting".
      { date: "2026-10-12", location: "Collection Point" },
    ],
  },
};

function mockPage(api: ApiMock, batch: ApiQrTagPublic = qr) {
  api
    .on(ep.getPublicProductLabelValues, () => ok(label))
    .on(ep.getQRTagPublicData, () => ok(batch));
}

test.use({ profile: null, companyId: null });

test("desktop: the journey lists the batch's steps, with the label's tabs in the header", async ({ page, api, tr }) => {
  mockPage(api);
  await page.goto(`/p-cd/${UUID}/${TAG}/journey`);

  await expect(page.getByRole("heading", { level: 1, name: tr("b2c.titles.productJourney") })).toBeVisible();
  await expect(page.getByText("Export bagging")).toBeVisible();
  await expect(page.getByText(tr("b2c.texts.stepOf", { step: 1, steps: 2 }))).toBeVisible();
  await expect(page.getByText(tr("b2c.texts.harvesting"))).toBeVisible();
  await expect(page.getByText(tr("b2c.texts.farmersFrom", { producer: "Hill Co-op" }))).toBeVisible();
  await expect(page.getByText(tr("b2c.texts.tracedBatch"))).toBeVisible();

  const nav = page.getByRole("navigation", { name: tr("b2c.titles.productInformation") });
  await expect(nav).toHaveCount(1);
  await expect(nav.getByRole("link", { name: tr("b2c.fields.fairPrices") })).toBeVisible();
  await expect(nav.getByRole("link", { name: tr("b2c.fields.producers") })).toHaveCount(0);
  const box = await nav.boundingBox();
  expect(box!.y).toBeLessThan(200);
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the tabs move to a bar at the bottom of the screen", async ({ page, api, tr }) => {
    mockPage(api);
    await page.goto(`/p-cd/${UUID}/${TAG}/journey`);

    const nav = page.getByRole("navigation", { name: tr("b2c.titles.productInformation") });
    await expect(nav).toHaveCount(1);
    const box = await nav.boundingBox();
    expect(box!.y + box!.height).toBeGreaterThan(800);

    await nav.getByRole("link", { name: tr("common.fields.quality") }).click();
    await expect(page).toHaveURL(new RegExp(`/p-cd/${UUID}/${TAG}/quality$`));
    await expect(page.getByText(tr("b2c.texts.noCuppingScoreRecorded"))).toBeVisible();
  });
});

test("the intro links to every enabled tab", async ({ page, api, tr }) => {
  mockPage(api);
  await page.goto(`/p-cd/${UUID}/${TAG}`);

  await expect(page.getByRole("heading", { level: 1, name: PRODUCT })).toBeVisible();
  await expect(page.getByText("Washed arabica from the hills.")).toBeVisible();
  await page.getByRole("link", { name: tr("b2c.buttons.discoverTheJourney") }).click();
  await expect(page).toHaveURL(new RegExp(`/p-cd/${UUID}/${TAG}/journey$`));
});

test("each chapter ends with a link to the next one; the last has none", async ({ page, api, tr }) => {
  mockPage(api, { ...qr, orderId: "LOT-7" });
  await page.goto(`/p-cd/${UUID}/${TAG}/journey`);

  await expect(page.getByText(tr("b2c.texts.scannedLot", { lot: "LOT-7" })).first()).toBeVisible();
  const next = page.getByRole("region", { name: tr("b2c.titles.nextChapter") });
  await expect(next.getByText(tr("b2c.fields.fairPrices"), { exact: true })).toBeVisible();
  await next.getByRole("link", { name: tr("b2c.buttons.continue") }).click();
  await expect(page).toHaveURL(new RegExp(`/p-cd/${UUID}/${TAG}/fair-prices$`));

  await page.goto(`/p-cd/${UUID}/${TAG}/feedback`);
  await expect(page.getByRole("heading", { level: 1, name: tr("b2c.titles.feedback") })).toBeVisible();
  await expect(page.getByRole("link", { name: tr("b2c.buttons.continue") })).toHaveCount(0);
});

test("a producer price that wasn't recorded is not drawn as $0", async ({ page, api, tr }) => {
  mockPage(api);
  await page.goto(`/p-cd/${UUID}/${TAG}/fair-prices`);

  await expect(page.getByText(tr("b2c.fields.worldMarketPriceForArabica"))).toBeVisible();
  await expect(page.getByText(tr("b2c.texts.notRecorded"))).toBeVisible();
  await expect(page.getByText("$0", { exact: true })).toHaveCount(0);
});

test("a recorded producer price is compared with the world market price", async ({ page, api, tr }) => {
  mockPage(api, { ...qr, priceToProducer: 12.4 });
  await page.goto(`/p-cd/${UUID}/${TAG}/fair-prices`);

  // World market: 4.2 $/lb = 10 $/kg (rounded up); producer: 13 $/kg.
  await expect(page.getByText("$13").first()).toBeVisible();
  await expect(page.getByText(`+30% ${tr("b2c.texts.vsWorldMarketPrice")}`)).toBeVisible();
});

test("feedback is sent with the questionnaire answers and thanked", async ({ page, api, tr }) => {
  mockPage(api);
  api.on(ep.addProductLabelFeedback, () => ({ status: "OK" as const }));
  await page.goto(`/p-cd/${UUID}/${TAG}/feedback`);

  await page.getByRole("textbox", { name: tr("b2c.fields.theProducersOfLookForward", { productName: PRODUCT }) }).fill("Very sweet.");
  await page.getByRole("radio", { name: tr("b2c.fields.better") }).check();
  await page.getByRole("radio", { name: tr("b2c.fields.female") }).check();

  // Consent is required.
  await page.getByRole("button", { name: tr("b2c.buttons.submit") }).click();
  await expect(page.getByText(tr("b2c.errors.gdprConsentIsRequired"))).toBeVisible();
  expect(api.callsTo(ep.addProductLabelFeedback)).toHaveLength(0);

  await page.getByRole("checkbox", { name: tr("b2c.fields.gdprConsent") }).click();
  await page.getByRole("button", { name: tr("b2c.buttons.submit") }).click();

  await expect(page.getByRole("heading", { name: tr("b2c.titles.thankYouForYourFeedback") })).toBeVisible();
  const [call] = api.callsTo(ep.addProductLabelFeedback);
  expect(call.path).toBe(`/api/public/product/label/feedback/${UUID}`);
  expect(call.body).toMatchObject({
    feedback: "Very sweet.",
    gdprConsent: true,
    questionnaireAnswers: { rateTaste: "Better", gender: "Female" },
  });
});
