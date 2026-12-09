import type { ApiPayment, ApiProductLabelFeedback } from "@/client/types.gen";
import { ep } from "@/lib/endpoints";
import { tr } from "../tr";
import { expect, test } from "./fixtures";
import { ok, paged } from "./api-mock";

test.describe("payments list", () => {
  /**
   * The list shows and filters by the type recorded on the payment, not by the delivery's preferred
   * way of payment: an offsetting payment of a cash delivery is listed as offsetting.
   */
  test("shows and filters by the recorded payment type", async ({ page, api }) => {
    const payments: ApiPayment[] = [
      { id: 1, paymentType: "OFFSETTING", preferredWayOfPayment: "CASH", amount: 10, currency: "EUR", paymentStatus: "CONFIRMED" },
      { id: 2, preferredWayOfPayment: "BANK_TRANSFER", amount: 20, currency: "EUR", paymentStatus: "CONFIRMED" },
    ];
    api
      .on(ep.listPaymentsByCompany, ({ url }) => {
        const type = url.searchParams.get("paymentType");
        return paged(type ? payments.filter((p) => p.paymentType === type) : payments);
      })
      .on(ep.listBulkPaymentsByCompany, () => paged([]))
      // The stock permissions come from the user's role in the company.
      .on(ep.getCompanyUsers, () => ok([{ id: 102, email: "coadmin@inatrace.test", companyRole: "COMPANY_ADMIN" }]));

    await page.goto("/my-stock/payments");
    const rows = page.getByRole("table").first().locator("tbody tr");
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText(tr("stock.payments.fields.offsetting"));
    await expect(rows.nth(0)).not.toContainText(tr("stock.payments.fields.cash"));
    // No recorded type: a dash, not the preferred way of payment.
    await expect(rows.nth(1)).not.toContainText(tr("stock.payments.fields.bankTransfer"));

    await page.getByRole("combobox").filter({ hasText: tr("stock.payments.fields.anyWayOfPayment") }).click();
    // A payment is never recorded as Unknown.
    await expect(page.getByRole("option", { name: tr("stock.fields.unknown") })).toHaveCount(0);
    await page.getByRole("option", { name: tr("stock.payments.fields.offsetting") }).click();

    await expect(rows).toHaveCount(1);
    const last = api.callsTo(ep.listPaymentsByCompany).at(-1)!.url.searchParams;
    expect(last.get("paymentType")).toBe("OFFSETTING");
    expect(last.has("preferredWayOfPayment")).toBe(false);
  });
});

test.describe("label feedback", () => {
  /**
   * Feedback is read through the authenticated product route, which (unlike the public list) carries
   * the consumers' e-mail and answers; the e-mail export pages through all of it.
   */
  test("lists feedback by label id and exports every e-mail", async ({ page, api }) => {
    const feedback = (i: number): ApiProductLabelFeedback => ({
      id: i,
      email: `buyer${i}@shop.test`,
      type: "PRAISE",
      questionnaireAnswers: { gender: "FEMALE" },
    });
    const all = Array.from({ length: 130 }, (_, i) => feedback(i + 1));
    api
      .on(ep.getProduct, () => ok({ id: 1, name: "Coffee" }))
      .on(ep.getProductLabel, () => ok({ id: 2, uuid: "label-uuid", title: "Label A", productId: 1 }))
      .on(ep.listProductLabelFeedbacksForLabel, ({ params, url }) => {
        expect(params.id).toBe("2");
        const limit = Number(url.searchParams.get("limit") ?? 100);
        const offset = Number(url.searchParams.get("offset") ?? 0);
        return paged(all.slice(offset, offset + limit), all.length);
      });

    await page.goto("/product-labels/1/labels/2/feedback");
    await expect(page.getByText("buyer1@shop.test").first()).toBeVisible();
    expect(api.callsTo(ep.listProductLabelFeedbacks)).toHaveLength(0);

    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: tr("products.labelPages.buttons.downloadEMails") }).click();
    const file = await download;
    const csv = await (await file.createReadStream()).toArray();
    const text = Buffer.concat(csv).toString();
    expect(text).toContain("buyer1@shop.test,");
    expect(text).toContain("buyer130@shop.test,");
    const exportCalls = api
      .callsTo(ep.listProductLabelFeedbacksForLabel)
      .filter((c) => c.url.searchParams.get("sort") === "DESC" && c.url.searchParams.get("limit") === "100");
    expect(exportCalls.map((c) => c.url.searchParams.get("offset"))).toEqual(["0", "100"]);
  });
});
