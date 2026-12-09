import type { ApiCompanyUser } from "@/client/types.gen";
import { ep } from "@/lib/endpoints";
import { profiles } from "../factories";
import { tr, trLabel } from "../tr";
import { expect, test } from "./fixtures";
import { ok } from "./api-mock";

/**
 * A company admin adds an existing active user to their company: they can't list all users, so the
 * account is found by its complete e-mail (`/company/profile/{id}/user-candidate`), and the role is
 * sent with ADD_USER_TO_COMPANY.
 */
const COMPANY_ID = 1;
const member: ApiCompanyUser = {
  id: 5,
  name: "Mia",
  surname: "Member",
  email: "mia@coop.test",
  companyRole: "COMPANY_USER",
};
const candidate = { id: 9, name: "Nina", surname: "New", email: "nina@coop.test" };

test.use({ profile: profiles.companyAdmin({ companyId: COMPANY_ID }), companyId: COMPANY_ID });

test("a company admin adds a user found by complete e-mail, with a role", async ({ page, api }) => {
  let members = [member];
  api
    .on(ep.getCompanyUsers, () => ok(members))
    .on(ep.findCompanyUserCandidate, ({ url }) => {
      const email = url.searchParams.get("email");
      if (email === candidate.email) return ok([candidate]);
      if (email === member.email) return ok([{ id: member.id, name: member.name, surname: member.surname, email: member.email }]);
      return ok([]);
    })
    .on(ep.executeCompanyAction, ({ body }) => {
      members = [...members, { ...candidate, companyRole: body.companyUserRole }];
      return ok(null as never);
    });

  await page.goto(`/companies/${COMPANY_ID}/users`);
  await page.getByRole("button", { name: tr("companies.buttons.addNew") }).click();

  const email = page.getByPlaceholder(tr("companies.placeholders.completeEMailAddress"));
  // A partial address is never looked up.
  await email.fill("nina@");
  await expect(page.getByText(tr("companies.descriptions.enterTheCompleteEMail"))).toBeVisible();

  await email.fill("nobody@coop.test");
  await expect(page.getByText(tr("companies.texts.noActiveUserWithThisEMail"))).toBeVisible();

  await email.fill(member.email!);
  await expect(page.getByText(tr("companies.texts.alreadyAMember", { name: "Mia", surname: "Member" }))).toBeVisible();

  await email.fill(candidate.email);
  await expect(page.getByText(tr("companies.texts.userFound", { name: "Nina", surname: "New" }))).toBeVisible();
  expect(api.callsTo(ep.findCompanyUserCandidate).map((c) => c.url.searchParams.get("email"))).not.toContain("nina@");

  await page.getByRole("combobox", { name: trLabel("companies.fields.companyRole") }).click();
  await page.getByRole("option", { name: tr("enums.MANAGER") }).click();
  await page.getByRole("button", { name: tr("buttons.save") }).click();

  await expect(page.getByText(candidate.email)).toBeVisible();
  const actions = api.callsTo(ep.executeCompanyAction);
  expect(actions).toHaveLength(1);
  expect(actions[0].path).toBe("/api/company/execute/ADD_USER_TO_COMPANY");
  expect(actions[0].body).toEqual({ companyId: COMPANY_ID, userId: candidate.id, companyUserRole: "MANAGER" });
  // A company admin never reaches the system admin's user lists.
  expect(api.callsTo(ep.adminListUsers)).toHaveLength(0);
});
