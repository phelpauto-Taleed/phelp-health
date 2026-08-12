import { type TranslationKey, translate } from "@/lib/i18n";
import { useI18nStore } from "@/stores/i18n-store";

/** useT — returns a `t(key)` function bound to the current locale. */
export function useT(): (key: TranslationKey) => string {
  const locale = useI18nStore((s) => s.locale);
  return (key: TranslationKey) => translate(key, locale);
}
