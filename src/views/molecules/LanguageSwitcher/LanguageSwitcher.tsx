import { useTranslation } from "react-i18next";
import { changeLanguage, resolveLanguage, type Language } from "../../../i18n";
import { Select } from "../../atoms/Input/Input";

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation("common");
  return (
    <label className="language-switcher">
      <span className="sr-only">{t("language")}</span>
      <Select
        value={resolveLanguage(i18n.resolvedLanguage)}
        onChange={(event) =>
          void changeLanguage(event.target.value as Language)
        }
      >
        <option value="en" lang="en">
          English
        </option>
        <option value="fa" lang="fa">
          فارسی
        </option>
      </Select>
    </label>
  );
}
