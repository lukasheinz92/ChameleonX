// Target picker on the convert page: an "output format" dropdown and a "tool" dropdown.
// The server renders it for the uploaded file type (POST /conversions); the browser
// (src/chameleonx/pickerClient.ts) fills the tool list for the chosen format, preselects the
// recommended tool and writes "format,tool" into the hidden convert_to field.

import type { Category, SimpleTarget } from "../chameleonx/formats";
import { type Lang, type MessageKey, translate } from "../i18n/messages";

const fieldLabel = "flex flex-col gap-1.5 text-sm font-medium text-neutral-300";
const selectClass = `
  input py-3
  disabled:cursor-not-allowed disabled:opacity-50
`;

const FormatOption = ({ item, category }: { item: SimpleTarget; category: Category }) => (
  <option value={item.target} data-category={category} data-tools={item.converters.join(",")} safe>
    {item.target}
  </option>
);

export const TargetPicker = ({
  groups,
  lang,
  placeholder,
}: {
  groups: [Category, SimpleTarget[]][];
  lang: Lang;
  /** Text of the disabled first option; defaults to "Choose a format…". */
  placeholder?: string;
}) => {
  const t = (key: MessageKey, params?: Record<string, string | number>) =>
    translate(lang, key, params);
  const empty = groups.length === 0;
  return (
    <div class="cx-picker grid grid-cols-1 gap-4 sm:grid-cols-2">
      <label class={fieldLabel}>
        <span safe>{t("picker.format")}</span>
        <select id="cx-format" class={selectClass} disabled={empty} aria-label={t("picker.format")}>
          <option value="" selected disabled safe>
            {placeholder ?? (empty ? t("picker.none") : t("picker.chooseFormat"))}
          </option>
          {groups.map(([category, list]) => {
            const name = t(`category.${category}` as MessageKey);
            const popular = list.filter((item) => item.popular);
            const more = list.filter((item) => !item.popular);
            return (
              <>
                {popular.length > 0 ? (
                  <optgroup label={name}>
                    {popular.map((item) => (
                      <FormatOption item={item} category={category} />
                    ))}
                  </optgroup>
                ) : null}
                {more.length > 0 ? (
                  <optgroup
                    label={popular.length > 0 ? t("picker.moreGroup", { category: name }) : name}
                  >
                    {more.map((item) => (
                      <FormatOption item={item} category={category} />
                    ))}
                  </optgroup>
                ) : null}
              </>
            );
          })}
        </select>
      </label>
      <label class={fieldLabel}>
        <span safe>{t("picker.tool")}</span>
        <select id="cx-tool" class={selectClass} disabled aria-label={t("picker.tool")}>
          <option value="" safe>
            —
          </option>
        </select>
      </label>
      <input type="hidden" name="convert_to" value="" />
    </div>
  );
};

/** Before a file is uploaded: both dropdowns disabled, with a hint. */
export const EmptyTargetPicker = ({ lang }: { lang: Lang }) => (
  <TargetPicker groups={[]} lang={lang} placeholder={translate(lang, "picker.uploadFirst")} />
);
