// Target picker on the convert page: an "output format" dropdown and a "tool" dropdown.
// The server renders it for the uploaded file type (POST /conversions); the browser
// (src/chameleonx/pickerClient.ts) fills the tool list for the chosen format, preselects the
// recommended tool and writes "format,tool" into the hidden convert_to field.
//
// The format dropdown is a button that opens a panel of format chips in rows (grouped by kind,
// popular formats first, with a filter). The visually hidden <select id="cx-format"> under it
// holds the chosen value and the data the client reads (data-category, data-tools).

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

const Chip = ({ target }: { target: string }) => (
  <li>
    <button type="button" class="cx-chip" data-value={target} aria-pressed="false" safe>
      {target}
    </button>
  </li>
);

const FormatPanel = ({ groups, lang }: { groups: [Category, SimpleTarget[]][]; lang: Lang }) => (
  <div id="cx-format-panel" class="cx-format-panel hidden" role="dialog">
    <div class="sticky top-0 z-10 border-b border-neutral-700/70 bg-neutral-950 p-3">
      <input
        id="cx-format-filter"
        type="search"
        class="input py-2 text-sm"
        placeholder={translate(lang, "picker.filter")}
        aria-label={translate(lang, "picker.filter")}
        autocomplete="off"
      />
    </div>
    {groups.map(([category, list]) => {
      const popular = list.filter((item) => item.popular);
      const more = list.filter((item) => !item.popular);
      return (
        <section class="cx-format-group" data-category={category}>
          <header class="mb-2 text-xs font-semibold tracking-wider text-neutral-500 uppercase" safe>
            {translate(lang, `category.${category}` as MessageKey)}
          </header>
          {popular.length > 0 ? (
            <ul class="cx-chips">
              {popular.map((item) => (
                <Chip target={item.target} />
              ))}
            </ul>
          ) : null}
          {more.length > 0 ? (
            <details class="cx-more mt-2" open={popular.length === 0}>
              <summary
                class="
                  cursor-pointer text-xs text-neutral-500 select-none
                  hover:text-accent-500
                "
                safe
              >
                {translate(lang, "picker.more", { count: more.length })}
              </summary>
              <ul class="cx-chips mt-2">
                {more.map((item) => (
                  <Chip target={item.target} />
                ))}
              </ul>
            </details>
          ) : null}
        </section>
      );
    })}
    <p id="cx-format-nomatch" class="hidden p-4 text-sm text-neutral-500" safe>
      {translate(lang, "picker.noMatch")}
    </p>
  </div>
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
  const prompt = placeholder ?? (empty ? t("picker.none") : t("picker.chooseFormat"));
  return (
    <div class="cx-picker grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div class={`${fieldLabel} relative`}>
        <span id="cx-format-label" safe>
          {t("picker.format")}
        </span>
        <button
          type="button"
          id="cx-format-button"
          class={`${selectClass} cx-format-button`}
          disabled={empty}
          aria-haspopup="dialog"
          aria-expanded="false"
          aria-labelledby="cx-format-label cx-format-button"
          data-placeholder={prompt}
        >
          <span class="cx-format-current truncate" safe>
            {prompt}
          </span>
        </button>
        <select
          id="cx-format"
          class="sr-only"
          tabindex="-1"
          aria-hidden="true"
          disabled={empty}
          aria-label={t("picker.format")}
        >
          <option value="" selected disabled safe>
            {prompt}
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
        {empty ? null : <FormatPanel groups={groups} lang={lang} />}
      </div>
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
