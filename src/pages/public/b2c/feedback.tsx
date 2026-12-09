import { useTranslate } from "@refinedev/core";
import { useMutation } from "@tanstack/react-query";
import { CircleCheck, Send } from "lucide-react";
import { type ReactNode, useId } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { ApiProductLabelFeedback } from "@/client/types.gen";
import { CheckboxField, EMAIL_PATTERN, TextField, TextareaField } from "@/components/app/form-fields";
import { RichHtml } from "@/components/app/rich-html";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { ep } from "@/lib/endpoints";
import { call } from "@/lib/http";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useB2c } from "./context";
import { B2cCard, B2cMain, numbering } from "./layout";

type Option = { value: string; label: string };
const TASTE: Option[] = [
  { value: "Better", get label() { return t("b2c.fields.better"); } },
  { value: "Same", get label() { return t("b2c.fields.same"); } },
  { value: "Worse", get label() { return t("b2c.fields.worse"); } },
];
const GENDER: Option[] = [
  { value: "Male", get label() { return t("b2c.fields.male"); } },
  { value: "Female", get label() { return t("b2c.fields.female"); } },
  { value: "N/A", label: "N/A" },
];

type FeedbackForm = ApiProductLabelFeedback & { questionnaireAnswers: Record<string, string> };
const EMPTY: FeedbackForm = { feedback: "", email: "", gdprConsent: false, questionnaireAnswers: {} };

/** `feedback` (B2cFeedbackComponent) */
export function B2cFeedback() {
  const translate = useTranslate();
  const { uuid, productName, producerName, field } = useB2c();
  const { control, handleSubmit, reset, setValue } = useForm<FeedbackForm>({ defaultValues: EMPTY });
  const answers = useWatch({ control, name: "questionnaireAnswers" });

  const submit = useMutation({
    mutationFn: (body: FeedbackForm) => call(ep.addProductLabelFeedback, { path: { labelUid: uuid }, body }),
    onSuccess: () => reset(EMPTY),
  });

  if (submit.isSuccess) {
    return (
      <B2cMain title={translate("b2c.titles.feedback")} lead={translate("b2c.descriptions.feedback")}>
        <B2cCard className="items-center py-10 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CircleCheck className="size-7" aria-hidden />
          </span>
          <div className="flex flex-col gap-1" role="status">
            <h2 className="text-lg font-semibold text-neutral-900">{translate("b2c.titles.thankYouForYourFeedback")}</h2>
            <p className="text-neutral-600">{translate("b2c.texts.theProducersWillReadIt", { productName })}</p>
          </div>
          <button
            type="button"
            onClick={() => submit.reset()}
            className="inline-flex h-10 items-center rounded-full border border-neutral-200 px-5 text-sm font-medium text-neutral-700 transition hover:border-brand hover:text-brand"
          >
            {translate("b2c.buttons.sendMoreFeedback")}
          </button>
        </B2cCard>
      </B2cMain>
    );
  }

  const step = numbering();
  return (
    <B2cMain title={translate("b2c.titles.feedback")} lead={translate("b2c.descriptions.feedback")}>
      <form onSubmit={handleSubmit((v) => submit.mutate(v))} noValidate className="b2c-form">
        <B2cCard className="gap-8 md:p-8">
          <Step
            index={step()}
            title={translate("b2c.titles.yourOpinion")}
            hint={translate("b2c.texts.goesStraightTo", { producer: producerName || productName })}
          >
            <TextareaField
              control={control}
              name="feedback"
              label={translate("b2c.fields.theProducersOfLookForward", { productName })}
              description={translate("b2c.descriptions.describeInMax500Characters")}
              rules={{
                maxLength: {
                  value: 500,
                  message: translate("b2c.errors.feedbackShouldNotExceed500"),
                },
              }}
            />
          </Step>
          <Step index={step()} title={translate("b2c.titles.aFewQuestions")} hint={translate("b2c.texts.allAnswersAreOptional")}>
            <Choice
              legend={translate("b2c.fields.1HowWouldYouRate", { productName })}
              options={TASTE}
              value={answers?.rateTaste}
              onChange={(v) => setValue("questionnaireAnswers.rateTaste", v)}
            />
            <div className="sm:max-w-xs">
              <TextField
                control={control}
                name="questionnaireAnswers.age"
                type="number"
                label={translate("b2c.fields.2YourAge")}
                placeholder={translate("b2c.placeholders.enterYourAge")}
              />
            </div>
            <Choice
              legend={translate("b2c.fields.3Gender")}
              options={GENDER}
              value={answers?.gender}
              onChange={(v) => setValue("questionnaireAnswers.gender", v)}
            />
          </Step>
          <Step index={step()} title={translate("b2c.titles.stayInTouch")} hint={translate("b2c.texts.onlyIfYouWantAReply")}>
            <TextField
              control={control}
              name="email"
              type="email"
              label={translate("b2c.fields.inCaseYouWouldLike")}
              placeholder={translate("b2c.placeholders.enterEMail")}
              rules={{ pattern: EMAIL_PATTERN }}
            />
            <div className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
              <span className="text-sm font-medium text-neutral-900">{translate("b2c.fields.permissionToContact")}</span>
              <RichHtml html={field("settings.gdprText")} className="text-xs/relaxed text-neutral-600" />
              <CheckboxField
                control={control}
                name="gdprConsent"
                label={translate("b2c.fields.gdprConsent")}
                rules={{ validate: (v) => !!v || translate("b2c.errors.gdprConsentIsRequired") }}
              />
            </div>
          </Step>
          <div className={cn(STEP_ROW, "border-t border-neutral-200 pt-6")}>
            <span className="hidden lg:block" />
            <button
              type="submit"
              disabled={submit.isPending}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-accent px-8 text-sm font-semibold text-brand-accent-foreground shadow-sm transition hover:brightness-95 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:opacity-60 sm:w-auto sm:justify-self-start"
            >
              {submit.isPending ? <Spinner className="size-4" /> : <Send className="size-4" aria-hidden />}
              {translate("b2c.buttons.submit")}
            </button>
          </div>
        </B2cCard>
      </form>
    </B2cMain>
  );
}

/** Title column and field column of a form step, side by side from `lg` up. */
const STEP_ROW = "grid gap-5 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] lg:gap-12";

/** One part of the form: its number, title and a hint, then the fields. */
function Step({ index, title, hint, children }: { index: string; title: string; hint: string; children: ReactNode }) {
  return (
    <section className={cn(STEP_ROW, "border-neutral-200 [&:not(:first-child)]:border-t [&:not(:first-child)]:pt-8")}>
      <div className="flex flex-col gap-1.5">
        <span className="font-mono text-xs text-neutral-400">{index}</span>
        <h2 className="text-lg/snug font-medium tracking-tight text-brand-heading">{title}</h2>
        <p className="text-sm text-neutral-500">{hint}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-6">{children}</div>
    </section>
  );
}

/**
 * One answer out of a few, as pills with a radio mark (so they don't read as text inputs): native radios laid over
 * them (arrow keys, labels for free).
 */
function Choice({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: Option[];
  value?: string;
  onChange: (value: string) => void;
}) {
  const name = useId();
  return (
    <fieldset className="flex min-w-0 flex-col">
      <legend className="mb-3 text-sm font-medium text-neutral-900">{legend}</legend>
      <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
        {options.map((o) => {
          const checked = value === o.value;
          return (
            <label
              key={o.value}
              className={cn(
                "relative inline-flex h-11 min-w-0 cursor-pointer items-center justify-center gap-2 rounded-full border px-3 text-sm transition select-none has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-brand/25 sm:min-w-24 sm:justify-start sm:gap-2.5 sm:pr-5 sm:pl-3.5",
                checked
                  ? "border-brand bg-brand/[0.06] font-medium text-neutral-900"
                  : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-400 hover:bg-neutral-50"
              )}
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={checked}
                onChange={() => onChange(o.value)}
                className="absolute inset-0 cursor-pointer appearance-none rounded-full outline-none"
              />
              <span
                aria-hidden
                className={cn(
                  "flex size-[18px] shrink-0 items-center justify-center rounded-full border-2 bg-white transition-colors",
                  checked ? "border-brand" : "border-neutral-300"
                )}
              >
                <span className={cn("size-2 rounded-full bg-brand transition-transform", checked ? "scale-100" : "scale-0")} />
              </span>
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
