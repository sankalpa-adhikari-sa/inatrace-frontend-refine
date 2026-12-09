import { useNotification, useTranslate } from "@refinedev/core";
import { FileSpreadsheet } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import type { ApiDocument, ApiUserCustomer, ApiUserCustomerImportRowValidationError } from "@/client/types.gen";
import { SimpleSelect } from "@/components/app/controls";
import { PageHeader, Section } from "@/components/app/page";
import { UploadField } from "@/components/app/upload-field";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useSelectedCompany } from "@/hooks/use-session";
import { getLocale, t } from "@/lib/i18n";
import { formatLocation } from "./list";
import { call, callRaw, useInvalidateData } from "@/lib/http";
import { ep } from "@/lib/endpoints";

const SPREADSHEET_TYPES = "application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const CELL_ERRORS: Record<string, string> = {
  get INCORRECT_TYPE() { return t("userCustomers.errors.theValueInTheCell"); },
  get REQUIRED() { return t("userCustomers.errors.theCellCannotBeEmpty"); },
  get INVALID_VALUE() { return t("userCustomers.errors.theProvidedValueInThe"); },
  get INVALID_GEODATA() { return t("userCustomers.errors.invalidGeoData"); },
};

/** A Kobo export sheet whose geometry column the backend could not pick: choose a column index, or "-1" to skip it. */
type KoboSheet = { id: string; name: string; headers: string[]; selected: string };

function toKoboSheets(unresolved: Record<string, string[]>): KoboSheet[] {
  return Object.entries(unresolved).map(([key, headers]) => {
    const i = key.indexOf(":");
    return { id: key.slice(0, i), name: key.slice(i + 1), headers, selected: "" };
  });
}

function templateFor(countryCode?: string) {
  if (countryCode === "RW") return "/farmer-import/Template_list_of_farmers_Rwanda_en.xlsx";
  if (countryCode === "HN") return "/farmer-import/Plantilla_listado_de_agricultores_Honduras_es.xlsx";
  if (getLocale() === "es") return "/farmer-import/Plantilla_listado_de_agricultores_otros_paises_es.xlsx";
  return "/farmer-import/Template_list_of_farmers_other_countries_en.xlsx";
}

/** `/my-farmers/import` */
export function FarmerImport() {
  const translate = useTranslate();
  const { company, companyId } = useSelectedCompany();
  const navigate = useNavigate();
  const { open: notify } = useNotification();
  const invalidate = useInvalidateData();
  const { control, watch } = useForm<{ file: ApiDocument | null }>({ defaultValues: { file: null } });
  const file = watch("file");
  const [importing, setImporting] = useState(false);
  const [duplicates, setDuplicates] = useState<ApiUserCustomer[]>([]);
  const [errors, setErrors] = useState<ApiUserCustomerImportRowValidationError[]>([]);
  // The document the duplicates came from; the decisions on them are sent against it.
  const [importedDocumentId, setImportedDocumentId] = useState<number | null>(null);
  // Kobo sheet choices belong to one document and are sent again with every call for it.
  const [kobo, setKobo] = useState<{ documentId: number; sheets: KoboSheet[] } | null>(null);
  const [koboSelections, setKoboSelections] = useState<string[]>([]);
  const [deciding, setDeciding] = useState(false);
  const koboSheets = kobo && kobo.documentId === file?.id ? kobo.sheets : [];

  async function runImport() {
    if (!file?.id || companyId == null) return;
    // Never keep duplicates or errors from an earlier file: a decision on a stale duplicate
    // would be sent against a document that is no longer selected.
    setErrors([]);
    setDuplicates([]);
    setImportedDocumentId(null);
    let selections: string[] = [];
    if (koboSheets.length) {
      if (koboSheets.some((sheet) => sheet.selected === "")) {
        notify?.({ type: "error", message: translate("userCustomers.notifications.chooseAnActionForEverySheet") });
        return;
      }
      selections = koboSheets.map((sheet) => `${sheet.id}:${sheet.selected}`);
    }
    setKoboSelections(selections);
    const documentId = file.id;
    setImporting(true);
    try {
      // This endpoint returns the import result directly, not in the usual envelope.
      const result = await callRaw(ep.importFarmersSpreadsheet, {
        path: { companyId, documentId },
        query: { koboSelections: selections.length ? selections : undefined },
      });
      if (!result) return;
      if (result.unresolvedKoboSheets && Object.keys(result.unresolvedKoboSheets).length) {
        setKobo({ documentId, sheets: toKoboSheets(result.unresolvedKoboSheets) });
        return;
      }
      if (result.validationErrors?.length) {
        setErrors(result.validationErrors);
        notify?.({
          type: "error",
          message: translate("userCustomers.notifications.importFailed"),
          description: translate("userCustomers.notifications.thereAreValidationErrorsIn"),
        });
      } else if (result.duplicates?.length) {
        setDuplicates(result.duplicates);
        setImportedDocumentId(documentId);
        notify?.({
          type: "error",
          message: translate("userCustomers.notifications.duplicatesFound"),
          description: translate("userCustomers.notifications.someFarmersMayAlreadyExist"),
        });
      } else if (!result.successful) {
        notify?.({
          type: "error",
          message: translate("userCustomers.notifications.importFailed"),
          description: translate("userCustomers.notifications.noFarmersImported"),
        });
      } else {
        notify?.({
          type: "success",
          message: translate("userCustomers.notifications.farmersSuccessfullyImported"),
          description: translate("userCustomers.notifications.pleaseCheckTheDataOn"),
        });
        navigate("/my-farmers");
      }
    } finally {
      setImporting(false);
    }
  }

  /** Add the row's plots to the farmer it matched, or import it as a farmer of its own. */
  async function decide(user: ApiUserCustomer, index: number, action: "plots" | "separate") {
    if (deciding || companyId == null || importedDocumentId == null) return;
    setDeciding(true);
    try {
      const args = {
        path: { companyId, documentId: importedDocumentId },
        query: { koboSelections: koboSelections.length ? koboSelections : undefined },
        body: user,
      };
      if (action === "plots") await call(ep.confirmImportedFarmerPlots, args);
      else await call(ep.createSeparateImportedFarmer, args);
      void invalidate();
      notify?.({
        type: "success",
        message:
          action === "plots"
            ? translate("userCustomers.notifications.plotsAddedToTheExistingFarmer")
            : translate("userCustomers.notifications.farmerSuccessfullyImported"),
      });
      setDuplicates((d) => d.filter((_, i) => i !== index));
    } finally {
      setDeciding(false);
    }
  }

  return (
    <>
      <PageHeader
        title={translate("userCustomers.titles.importFarmers")}
        breadcrumbs={[{ label: translate("userCustomers.titles.farmers"), to: "/my-farmers" }]}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={translate("userCustomers.titles.template")}>
          <a
            href={templateFor(company?.headquarters?.country?.code)}
            className="flex items-center gap-2 text-sm underline underline-offset-4"
            download
          >
            <FileSpreadsheet className="size-5" />
            {translate("userCustomers.texts.clickToDownloadExcelTemplate")}
          </a>
        </Section>
        <Section title={translate("userCustomers.titles.uploadData")}>
          <UploadField
            control={control}
            name="file"
            label={translate("userCustomers.fields.spreadsheetOfFarmers")}
            description={translate("userCustomers.descriptions.uploadAnExcelSpreadsheetOf")}
            accept={SPREADSHEET_TYPES}
          />
          {koboSheets.length > 0 && (
            <div className="flex flex-col gap-3">
              <p className="text-xs text-muted-foreground">
                {translate("userCustomers.descriptions.chooseTheGeometryColumnFor")}
              </p>
              {koboSheets.map((sheet, s) => (
                <Field key={sheet.id}>
                  <FieldLabel htmlFor={`kobo-sheet-${sheet.id}`}>{sheet.name}</FieldLabel>
                  <SimpleSelect
                    id={`kobo-sheet-${sheet.id}`}
                    options={[
                      { value: "", label: translate("userCustomers.placeholders.chooseAnAction") },
                      // Columns starting with "_" are Kobo's own metadata.
                      ...sheet.headers.flatMap((header, column) =>
                        header && !header.startsWith("_") ? [{ value: String(column), label: header }] : []
                      ),
                      { value: "-1", label: translate("userCustomers.fields.skipThisSheet") },
                    ]}
                    value={sheet.selected}
                    onChange={(v) =>
                      setKobo((k) =>
                        k && { ...k, sheets: k.sheets.map((x, i) => (i === s ? { ...x, selected: v ?? "" } : x)) }
                      )
                    }
                  />
                </Field>
              ))}
            </div>
          )}
          <Button className="self-start" disabled={!file || importing} onClick={runImport}>
            {importing && <Spinner />}
            {translate("userCustomers.buttons.import")}
          </Button>
        </Section>
      </div>

      {errors.length > 0 && (
        <Section title={translate("userCustomers.titles.validationErrors")}>
          <ul className="flex flex-col gap-2 text-xs">
            {errors.map((row) => (
              <li key={row.rowIndex}>
                <span className="font-medium">
                  {translate("userCustomers.errors.errorsInRow")} {(row.rowIndex ?? 0) + 1}:
                </span>
                <ul className="ml-4 list-disc">
                  {row.columnValidationErrors?.map((c) => (
                    <li key={c.cellAddress}>
                      {translate("userCustomers.errors.errorInCell", { cellAddress: c.cellAddress })}{" "}
                      {CELL_ERRORS[c.errorType ?? ""] ?? "/"}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {duplicates.length > 0 && (
        <Section plain title={translate("userCustomers.titles.duplicates")}>
          <ul className="flex flex-col gap-2">
            {duplicates.map((d, i) => (
              <li
                key={`${d.name}-${d.surname}-${i}`}
                className="flex flex-wrap items-center gap-2 rounded-md bg-muted/50 px-3 py-2 text-xs"
              >
                <span className="flex-1">
                  {/* The backend matches a duplicate by name, surname and city. */}
                  {d.name} {d.surname}, {d.location?.address?.city || formatLocation(d)}
                </span>
                <Button size="sm" disabled={deciding} onClick={() => decide(d, i, "plots")}>
                  {translate("userCustomers.buttons.addPlotsToExistingFarmer")}
                </Button>
                <Button size="sm" variant="outline" disabled={deciding} onClick={() => decide(d, i, "separate")}>
                  {translate("userCustomers.buttons.createSeparateFarmer")}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={deciding}
                  onClick={() => setDuplicates((x) => x.filter((_, j) => j !== i))}
                >
                  {translate("userCustomers.buttons.skip")}
                </Button>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
