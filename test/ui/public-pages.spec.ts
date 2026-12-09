import type { ApiKnowledgeBlog } from "@/client/types.gen";
import { ep } from "@/lib/endpoints";
import { ok } from "./api-mock";
import { expect, test } from "./fixtures";

/** The public pages outside the product page: a knowledge blog article and the policies. */
test.use({ profile: null, companyId: null });

const blog: ApiKnowledgeBlog = {
  id: 7,
  type: "QUALITY",
  title: "How we cup our coffee",
  date: "2026-11-20",
  summary: "<p>Every lot is cupped three times.</p>",
  content: "<h3>Sampling the lot</h3><p>We roast 300 g from every tenth bag.</p>",
  youtubeUrl: "youtube.com/watch?v=abc",
  documents: [{ storageKey: "doc-1", name: "Cupping protocol.pdf", contentType: "application/pdf" }],
};

test("a knowledge blog article shows its text, video link and attachments", async ({ page, api, tr }) => {
  api.on(ep.getPublicProductKnowledgeBlog, () => ok(blog));
  await page.goto("/blog/1/quality/7");

  await expect(page.getByRole("heading", { level: 1, name: blog.title })).toBeVisible();
  await expect(page.getByText("Every lot is cupped three times.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sampling the lot" })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(tr("public.buttons.watchOnYoutube")) })).toHaveAttribute(
    "href",
    "http://youtube.com/watch?v=abc"
  );
  await expect(page.getByText("Cupping protocol.pdf")).toBeVisible();
  await expect(page.getByRole("link", { name: tr("public.buttons.download") })).toHaveAttribute("download", "Cupping protocol.pdf");
});

test("a YouTube video link becomes a player that loads only when played", async ({ page, api, tr }) => {
  api.on(ep.getPublicProductKnowledgeBlog, () =>
    ok({ ...blog, youtubeUrl: "https://youtu.be/abcdefghijk", documents: [{ storageKey: "img-1", name: "Drying beds.jpg", contentType: "image/jpeg" }] })
  );
  await page.route("**/api/public/document/**", (r) => r.fulfill({ status: 200, contentType: "image/jpeg", body: "" }));
  await page.goto("/blog/1/quality/7");

  await expect(page.getByRole("button", { name: tr("public.buttons.playVideo") })).toBeVisible();
  await expect(page.locator('iframe[src*="youtube"]')).toHaveCount(0);
  await expect(page.getByRole("heading", { name: tr("public.titles.photos") })).toBeVisible();
  await page.getByRole("button", { name: /Drying beds\.jpg/ }).click();
  await expect(page.getByRole("dialog").getByText("Drying beds.jpg")).toBeVisible();
});

test("attachments switch between grid and list, and the choice is kept", async ({ page, api, tr }) => {
  api.on(ep.getPublicProductKnowledgeBlog, () => ok(blog));
  await page.goto("/blog/1/quality/7");

  const documents = page.getByRole("group", { name: tr("public.titles.documents") });
  await expect(documents.getByRole("button", { name: tr("public.buttons.gridView") })).toHaveAttribute("aria-pressed", "true");
  await documents.getByRole("button", { name: tr("public.buttons.listView") }).click();
  await expect(documents.getByRole("button", { name: tr("public.buttons.listView") })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("PDF", { exact: true })).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("group", { name: tr("public.titles.documents") }).getByRole("button", { name: tr("public.buttons.listView") })
  ).toHaveAttribute("aria-pressed", "true");
});

test("a policy lists its sections and links to the other policies", async ({ page, tr }) => {
  await page.goto("/s/privacy");

  await expect(page.getByRole("heading", { level: 1, name: tr("public.buttons.privacyPolicy") })).toBeVisible();
  const sections = page.getByRole("navigation", { name: tr("public.titles.onThisPage") });
  await sections.getByRole("link", { name: "Collection of personal information" }).click();
  await expect(page).toHaveURL(/#collection-of-personal-information$/);

  await page.getByRole("link", { name: tr("public.buttons.cookiePolicy") }).first().click();
  await expect(page).toHaveURL(/\/s\/cookies$/);
  await expect(page.getByRole("button", { name: tr("public.buttons.cookieSettings") })).toBeVisible();
});
