import type { ApiResponseApiDocument, ApiUserCustomer } from "@/client/types.gen";
import { endpoint } from "@/lib/endpoint";
import { ep } from "@/lib/endpoints";
import { profiles } from "../factories";
import { tr } from "../tr";
import { toasts } from "../pages/components";
import { expect, test } from "./fixtures";
import { ok } from "./api-mock";

/**
 * Importing farmers: a Kobo sheet whose geometry column is ambiguous is chosen first, and each possible
 * duplicate is then decided on its own: its plots go to the existing farmer, it becomes a separate
 * farmer, or it's skipped. Decisions are sent against the imported document with the same Kobo choices.
 */
const DOCUMENT_ID = 7;
// The upload goes through `uploadFile` (multipart), which has no `ep` entry.
const uploadDocument = endpoint<{ url: "/api/common/document" }, ApiResponseApiDocument>("post", "/api/common/document");

const duplicate = (over: Partial<ApiUserCustomer>): ApiUserCustomer => ({
  name: "Ana",
  surname: "Mukamana",
  location: { address: { city: "Huye", country: { id: 1, code: "DE", name: "Germany" } } },
  ...over,
});

test.use({ profile: profiles.systemAdmin({ companyIds: [1] }), companyId: 1 });

test("chooses the Kobo geometry column, then adds plots, creates a separate farmer or skips", async ({ page, api }) => {
  api
    .on(uploadDocument, () => ok({ id: DOCUMENT_ID, name: "farmers.xlsx", storageKey: "k1" }))
    .on(ep.importFarmersSpreadsheet, ({ url }) =>
      url.searchParams.get("koboSelections")
        ? { duplicates: [duplicate({ name: "Ana" }), duplicate({ name: "Bea" }), duplicate({ name: "Cleo" })] }
        : { unresolvedKoboSheets: { "2:Plots": ["_id", "geometry", "plot_name"] } },
    )
    .on(ep.confirmImportedFarmerPlots, () => ok(null as never))
    .on(ep.createSeparateImportedFarmer, () => ok(null as never));

  await page.goto("/my-farmers/import");
  await page.locator('input[type="file"]').setInputFiles({
    name: "farmers.xlsx",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: Buffer.from("x"),
  });
  const importButton = page.getByRole("button", { name: tr("userCustomers.buttons.import"), exact: true });
  await importButton.click();

  // The backend can't tell which column holds the plots: every sheet needs a choice before importing.
  await expect(page.getByText(tr("userCustomers.descriptions.chooseTheGeometryColumnFor"))).toBeVisible();
  await importButton.click();
  await expect(toasts(page, tr("userCustomers.notifications.chooseAnActionForEverySheet"))).toBeVisible();
  expect(api.callsTo(ep.importFarmersSpreadsheet)).toHaveLength(1);

  await page.getByRole("combobox", { name: "Plots" }).click();
  // Kobo's own "_" columns are not offered.
  await expect(page.getByRole("option", { name: "_id" })).toHaveCount(0);
  await page.getByRole("option", { name: "geometry", exact: true }).click();
  await importButton.click();

  await expect(page.getByText(/^Ana Mukamana, Huye/)).toBeVisible();
  expect(api.callsTo(ep.importFarmersSpreadsheet).at(-1)!.url.searchParams.get("koboSelections")).toBe("2:1");

  const row = (name: string) => page.getByRole("listitem").filter({ hasText: `${name} Mukamana` });

  await row("Ana").getByRole("button", { name: tr("userCustomers.buttons.addPlotsToExistingFarmer") }).click();
  await expect(row("Ana")).toHaveCount(0);
  const plots = api.callsTo(ep.confirmImportedFarmerPlots);
  expect(plots).toHaveLength(1);
  expect(plots[0].path).toBe(`/api/company/userCustomers/import/farmers/1/${DOCUMENT_ID}/confirm-plots`);
  expect(plots[0].url.searchParams.get("koboSelections")).toBe("2:1");
  expect(plots[0].body).toMatchObject({ name: "Ana", surname: "Mukamana" });

  await row("Bea").getByRole("button", { name: tr("userCustomers.buttons.createSeparateFarmer") }).click();
  await expect(row("Bea")).toHaveCount(0);
  expect(api.callsTo(ep.createSeparateImportedFarmer)[0].body).toMatchObject({ name: "Bea" });

  await row("Cleo").getByRole("button", { name: tr("userCustomers.buttons.skip"), exact: true }).click();
  await expect(row("Cleo")).toHaveCount(0);
  // Skipping only drops the card; farmers are never created from the client's copy.
  expect(api.callsTo(ep.addUserCustomer)).toHaveLength(0);
  expect(api.callsTo(ep.confirmImportedFarmerPlots)).toHaveLength(1);
  expect(api.callsTo(ep.createSeparateImportedFarmer)).toHaveLength(1);
});
