import { useTranslate } from "@refinedev/core";
import { FileText, ShieldCheck } from "lucide-react";
import { NavLink } from "react-router";
import { RichHtml } from "@/components/app/rich-html";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useB2c } from "./context";
import { B2cCard, B2cEmpty, B2cMain, Eyebrow, PROSE } from "./layout";

const DOCUMENTS = [
  {
    key: "terms-of-use",
    get title() { return t("b2c.titles.termsOfUse"); },
    field: "settings.termsOfUseText",
    Icon: FileText,
  },
  {
    key: "privacy-policy",
    get title() { return t("b2c.titles.privacyPolicy"); },
    field: "settings.privacyPolicyText",
    Icon: ShieldCheck,
  },
];

/** A legal text in a reading column, with both documents listed beside it from `lg` up. */
function Legal({ doc }: { doc: (typeof DOCUMENTS)[number] }) {
  const translate = useTranslate();
  const { base, field, producerName } = useB2c();
  const html = field(doc.field);
  return (
    <B2cMain title={doc.title}>
      <div className="grid items-start gap-4 md:gap-6 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        <nav
          aria-label={translate("b2c.titles.legal")}
          className="b2c-reveal order-2 flex flex-col gap-3 rounded-2xl border border-neutral-200/80 bg-white p-5 lg:sticky lg:top-24 lg:order-1"
        >
          <Eyebrow className="text-neutral-500">{producerName}</Eyebrow>
          <ul className="flex flex-col gap-1">
            {DOCUMENTS.map(({ key, title, Icon }) => (
              <li key={key}>
                <NavLink
                  to={`${base}/${key}`}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                      isActive ? "bg-brand/10 font-medium text-neutral-900" : "text-neutral-600 hover:bg-neutral-50"
                    )
                  }
                >
                  <Icon className="size-4 shrink-0 text-neutral-400" aria-hidden />
                  {title}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <B2cCard className="order-1 md:p-8 lg:order-2">
          {html ? (
            <RichHtml html={html} className={cn(PROSE, "max-w-3xl")} />
          ) : (
            <B2cEmpty Icon={doc.Icon}>{translate("b2c.texts.notPublishedForThisProduct")}</B2cEmpty>
          )}
        </B2cCard>
      </div>
    </B2cMain>
  );
}

/** `terms-of-use` (B2cTermsComponent) */
export function B2cTerms() {
  return <Legal doc={DOCUMENTS[0]} />;
}

/** `privacy-policy` (B2cPrivacyComponent) */
export function B2cPrivacy() {
  return <Legal doc={DOCUMENTS[1]} />;
}
