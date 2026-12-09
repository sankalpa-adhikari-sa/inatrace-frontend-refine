import { ep } from "@/lib/endpoints";
import { profiles } from "../factories";
import { tr } from "../tr";
import { expect, test } from "./fixtures";
import { type ApiMock, paged } from "./api-mock";

/**
 * The users list's "My users only" switch: a regional admin starts on their region and can narrow it to
 * the users of their own companies; a system admin starts on their own users and can widen it to everyone.
 */
const users = {
  regional: [{ id: 1, name: "Rita", surname: "Region", email: "rita@region.test", role: "USER", status: "ACTIVE" }],
  mine: [{ id: 2, name: "Milo", surname: "Mine", email: "milo@mine.test", role: "USER", status: "ACTIVE" }],
  all: [{ id: 3, name: "Alma", surname: "All", email: "alma@all.test", role: "USER", status: "ACTIVE" }],
} as const;

function mockLists(api: ApiMock) {
  api
    .on(ep.regionalAdminListUsers, () => paged([...users.regional]))
    .on(ep.listUsers, () => paged([...users.mine]))
    .on(ep.adminListUsers, () => paged([...users.all]))
    .on(ep.listCompanies, () => paged([{ id: 1, name: "Test Co-op" }]));
}

test.describe("regional admin", () => {
  test.use({ profile: profiles.regionalAdmin({ companyIds: [1] }), companyId: 1 });

  test("switches between the region and their own users", async ({ page, api }) => {
    mockLists(api);
    await page.goto("/users");

    const toggle = page.getByRole("switch", { name: tr("users.fields.myUsersOnly") });
    await expect(toggle).not.toBeChecked();
    await expect(page.getByText("rita@region.test").first()).toBeVisible();

    await toggle.click();
    await expect(page.getByText("milo@mine.test").first()).toBeVisible();
    await expect(page.getByText("rita@region.test")).toHaveCount(0);

    await toggle.click();
    await expect(page.getByText("rita@region.test").first()).toBeVisible();
  });
});

test.describe("system admin", () => {
  test.use({ profile: profiles.systemAdmin({ companyIds: [1] }), companyId: 1 });

  test("switches between their own users and all users", async ({ page, api }) => {
    mockLists(api);
    await page.goto("/users");

    const toggle = page.getByRole("switch", { name: tr("users.fields.myUsersOnly") });
    await expect(toggle).toBeChecked();
    await expect(page.getByText("milo@mine.test").first()).toBeVisible();

    await toggle.click();
    await expect(page.getByText("alma@all.test").first()).toBeVisible();
  });
});
