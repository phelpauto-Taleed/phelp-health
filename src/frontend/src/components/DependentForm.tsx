import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import { normalizePhone } from "@/lib/phone";
import { Loader2 } from "lucide-react";
import { useState } from "react";

/**
 * Shared dependents add/edit form.
 *
 * One source of truth reused by DependentsPage and ProfilePage Phase2Form.
 * All copy is sourced through i18n keys (EN + SW). Dynamic relationship and
 * gender option labels are resolved through literal-key mapping helpers so
 * the runtime string never reaches `t()` as a template literal.
 */

export type Relationship = "spouse" | "child" | "parent" | "sibling" | "other";
export type Gender = "male" | "female" | "other";

export type DependentFormValues = {
  name: string;
  relationship: string;
  birthDate: string;
  gender: string;
  phone: string;
  nationalId: string;
};

export type DependentFormErrors = Partial<
  Record<keyof DependentFormValues, string>
>;

export type DependentFormProps = {
  /** Initial values for edit mode. Omit (or pass undefined) for add mode. */
  initialValues?: Partial<DependentFormValues>;
  /** Existing dependents used for duplicate-name detection. */
  existingDependents: ReadonlyArray<{ name: string }>;
  /** When editing, the name of the dependent being edited (excluded from dup check). */
  excludeName?: string;
  mode: "add" | "edit";
  submitting?: boolean;
  onSubmit: (values: DependentFormValues) => void;
  onCancel: () => void;
};

const RELATIONSHIPS: Relationship[] = [
  "spouse",
  "child",
  "parent",
  "sibling",
  "other",
];
const GENDERS: Gender[] = ["male", "female", "other"];

const emptyValues: DependentFormValues = {
  name: "",
  relationship: "",
  birthDate: "",
  gender: "",
  phone: "",
  nationalId: "",
};

/**
 * Map a runtime relationship string to its literal TranslationKey.
 * Template-literal keys like `profile.dependents.relationships.${rel}`
 * cannot be passed to `t(key: TranslationKey)` — a mapping helper is required.
 */
export function relationshipLabelKey(rel: string): TranslationKey {
  switch (rel) {
    case "spouse":
      return "profile.dependents.relationships.spouse";
    case "child":
      return "profile.dependents.relationships.child";
    case "parent":
      return "profile.dependents.relationships.parent";
    case "sibling":
      return "profile.dependents.relationships.sibling";
    case "other":
      return "profile.dependents.relationships.other";
    default:
      return "profile.dependents.relationships.other";
  }
}

/** Map a runtime gender string to its literal TranslationKey. */
export function genderLabelKey(g: string): TranslationKey {
  switch (g) {
    case "male":
      return "profile.dependents.genders.male";
    case "female":
      return "profile.dependents.genders.female";
    case "other":
      return "profile.dependents.genders.other";
    default:
      return "profile.dependents.genders.other";
  }
}

const PHONE_RE = /^\+254[789]\d{8}$/;
const NATIONAL_ID_RE = /^\d{6,10}$/;

/**
 * Validate a dependent form payload. Returns a map of field -> translated
 * error message (already resolved through i18n). Exported so callers can
 * run validation without rendering the form (e.g. before opening it).
 */
export function validateDependent(
  values: DependentFormValues,
  existingDependents: ReadonlyArray<{ name: string }>,
  excludeName: string | undefined,
  t: (key: TranslationKey) => string,
): DependentFormErrors {
  const errors: DependentFormErrors = {};

  if (!values.name.trim()) {
    errors.name = t("profile.dependents.error.nameRequired");
  } else {
    const trimmedName = values.name.trim().toLowerCase();
    const duplicate = existingDependents.some((d) => {
      const existing = (d.name ?? "").trim().toLowerCase();
      return (
        existing === trimmedName &&
        existing !== (excludeName ?? "").trim().toLowerCase()
      );
    });
    if (duplicate) {
      errors.name = t("profile.dependents.error.duplicateName");
    }
  }

  if (!values.relationship) {
    errors.relationship = t("profile.dependents.error.relationshipRequired");
  }

  if (!values.gender) {
    errors.gender = t("profile.dependents.error.genderRequired");
  }

  if (values.phone.trim()) {
    const normalized = normalizePhone(values.phone);
    if (!PHONE_RE.test(normalized)) {
      errors.phone = t("profile.dependents.error.phoneFormat");
    }
  }

  if (values.nationalId.trim()) {
    if (!NATIONAL_ID_RE.test(values.nationalId.trim())) {
      errors.nationalId = t("profile.dependents.error.nationalIdFormat");
    }
  }

  if (values.birthDate) {
    const inputDate = new Date(values.birthDate);
    if (!Number.isNaN(inputDate.getTime())) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (inputDate > today) {
        errors.birthDate = t("profile.dependents.error.birthDateFuture");
      }
    }
  }

  return errors;
}

export function DependentForm({
  initialValues,
  existingDependents,
  excludeName,
  mode,
  submitting = false,
  onSubmit,
  onCancel,
}: DependentFormProps) {
  const t = useT();

  const [values, setValues] = useState<DependentFormValues>(() => ({
    ...emptyValues,
    ...initialValues,
  }));
  const [errors, setErrors] = useState<DependentFormErrors>({});

  function handleFieldChange<K extends keyof DependentFormValues>(
    key: K,
    value: DependentFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors = validateDependent(
      values,
      existingDependents,
      excludeName,
      t,
    );
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    onSubmit(values);
  }

  const titleKey: TranslationKey =
    mode === "edit"
      ? "profile.dependents.editTitle"
      : "profile.dependents.addTitle";

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <h3 className="font-display text-xl text-foreground">{t(titleKey)}</h3>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Name */}
        <div className="space-y-2">
          <Label htmlFor="dep-form-name">
            {t("profile.dependents.fields.name")}
          </Label>
          <Input
            id="dep-form-name"
            value={values.name}
            onChange={(e) => handleFieldChange("name", e.target.value)}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "dep-form-name-error" : undefined}
            data-ocid="dependent_form.name.input"
          />
          {errors.name && (
            <p
              id="dep-form-name-error"
              className="text-sm text-destructive"
              data-ocid="dependent_form.name.field_error"
              role="alert"
            >
              {errors.name}
            </p>
          )}
        </div>

        {/* Relationship */}
        <div className="space-y-2">
          <Label htmlFor="dep-form-relationship">
            {t("profile.dependents.fields.relationship")}
          </Label>
          <Select
            value={values.relationship}
            onValueChange={(v) => handleFieldChange("relationship", v)}
          >
            <SelectTrigger
              id="dep-form-relationship"
              aria-invalid={!!errors.relationship}
              aria-describedby={
                errors.relationship ? "dep-form-relationship-error" : undefined
              }
              aria-errormessage={
                errors.relationship ? "dep-form-relationship-error" : undefined
              }
              data-ocid="dependent_form.relationship.select"
            >
              <SelectValue
                placeholder={t(
                  "profile.dependents.fields.relationshipPlaceholder",
                )}
              />
            </SelectTrigger>
            <SelectContent>
              {RELATIONSHIPS.map((rel) => (
                <SelectItem key={rel} value={rel}>
                  {t(relationshipLabelKey(rel))}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.relationship && (
            <p
              id="dep-form-relationship-error"
              className="text-sm text-destructive"
              data-ocid="dependent_form.relationship.field_error"
              role="alert"
            >
              {errors.relationship}
            </p>
          )}
        </div>

        {/* Birth date */}
        <div className="space-y-2">
          <Label htmlFor="dep-form-birthDate">
            {t("profile.dependents.fields.birthDate")}
          </Label>
          <Input
            id="dep-form-birthDate"
            type="date"
            value={values.birthDate}
            onChange={(e) => handleFieldChange("birthDate", e.target.value)}
            aria-invalid={!!errors.birthDate}
            aria-describedby={
              errors.birthDate ? "dep-form-birthDate-error" : undefined
            }
            data-ocid="dependent_form.birthDate.input"
          />
          {errors.birthDate && (
            <p
              id="dep-form-birthDate-error"
              className="text-sm text-destructive"
              data-ocid="dependent_form.birthDate.field_error"
              role="alert"
            >
              {errors.birthDate}
            </p>
          )}
        </div>

        {/* Gender */}
        <div className="space-y-2">
          <Label htmlFor="dep-form-gender">
            {t("profile.dependents.fields.gender")}
          </Label>
          <Select
            value={values.gender}
            onValueChange={(v) => handleFieldChange("gender", v)}
          >
            <SelectTrigger
              id="dep-form-gender"
              aria-invalid={!!errors.gender}
              aria-describedby={
                errors.gender ? "dep-form-gender-error" : undefined
              }
              aria-errormessage={
                errors.gender ? "dep-form-gender-error" : undefined
              }
              data-ocid="dependent_form.gender.select"
            >
              <SelectValue
                placeholder={t("profile.dependents.fields.genderPlaceholder")}
              />
            </SelectTrigger>
            <SelectContent>
              {GENDERS.map((g) => (
                <SelectItem key={g} value={g}>
                  {t(genderLabelKey(g))}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.gender && (
            <p
              id="dep-form-gender-error"
              className="text-sm text-destructive"
              data-ocid="dependent_form.gender.field_error"
              role="alert"
            >
              {errors.gender}
            </p>
          )}
        </div>

        {/* Phone */}
        <div className="space-y-2">
          <Label htmlFor="dep-form-phone">
            {t("profile.dependents.fields.phone")}
          </Label>
          <Input
            id="dep-form-phone"
            type="tel"
            value={values.phone}
            onChange={(e) => handleFieldChange("phone", e.target.value)}
            aria-invalid={!!errors.phone}
            aria-describedby={errors.phone ? "dep-form-phone-error" : undefined}
            data-ocid="dependent_form.phone.input"
          />
          {errors.phone && (
            <p
              id="dep-form-phone-error"
              className="text-sm text-destructive"
              data-ocid="dependent_form.phone.field_error"
              role="alert"
            >
              {errors.phone}
            </p>
          )}
        </div>

        {/* National ID */}
        <div className="space-y-2">
          <Label htmlFor="dep-form-nationalId">
            {t("profile.dependents.fields.nationalId")}
          </Label>
          <Input
            id="dep-form-nationalId"
            value={values.nationalId}
            onChange={(e) => handleFieldChange("nationalId", e.target.value)}
            aria-invalid={!!errors.nationalId}
            aria-describedby={
              errors.nationalId ? "dep-form-nationalId-error" : undefined
            }
            data-ocid="dependent_form.nationalId.input"
          />
          {errors.nationalId && (
            <p
              id="dep-form-nationalId-error"
              className="text-sm text-destructive"
              data-ocid="dependent_form.nationalId.field_error"
              role="alert"
            >
              {errors.nationalId}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={submitting}
          data-ocid="dependent_form.cancel_button"
        >
          {t("profile.dependents.cancel")}
        </Button>
        <Button
          type="submit"
          disabled={submitting}
          className="bg-primary text-primary-foreground shadow-crimson hover:bg-primary/90"
          data-ocid="dependent_form.save_button"
        >
          {submitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {t("profile.dependents.submitting")}
            </>
          ) : (
            t("profile.dependents.save")
          )}
        </Button>
      </div>
    </form>
  );
}
