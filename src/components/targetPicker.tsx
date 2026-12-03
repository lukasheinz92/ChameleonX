// The popup of target formats and the hidden <select> it drives (see public/script.ts).
// Rendered on the convert page and by POST /conversions for the uploaded file type.
//
// - TargetPicker: one group per converter (CONVERTER_CHOICE=true, upstream's picker)
// - SimpleTargetPicker: one group per format category, the converter is chosen automatically
// - EmptyTargetPicker: before a file is uploaded (simple mode)

import { type Category, categoryOf, type SimpleTarget } from "../chameleonx/formats";
import { type Lang, type MessageKey, translate } from "../i18n/messages";

const popupClass = `
  convert_to_popup absolute z-30 mt-2 hidden max-h-[55vh] w-full flex-col overflow-x-hidden
  overflow-y-auto rounded-2xl border border-neutral-700 bg-neutral-950 shadow-2xl
  sm:max-h-[45vh]
`;

const groupClass = `
  convert_to_group flex w-full flex-col border-b border-neutral-700/70 p-4
  last:border-b-0
`;

const chipClass = `
  target cursor-pointer rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 py-1
  font-mono text-sm text-neutral-200 transition-colors
  hover:border-accent-500 hover:bg-accent-500/10 hover:text-accent-600
  focus-visible:border-accent-500
`;

const GroupHeader = ({ children }: { children: string }) => (
  <header class="mb-2 w-full text-xs font-semibold tracking-wider text-neutral-500 uppercase" safe>
    {children}
  </header>
);

const TargetButton = ({
  target,
  converter,
  label,
}: {
  target: string;
  converter: string;
  label?: string;
}) => (
  <button
    // https://stackoverflow.com/questions/121499/when-a-blur-event-occurs-how-can-i-find-out-which-element-focus-went-to#comment82388679_33325953
    tabindex={0}
    class={chipClass}
    data-value={`${target},${converter}`}
    data-target={target}
    data-converter={converter}
    data-category={categoryOf(target, converter) ?? ""}
    data-label={label}
    type="button"
    safe
  >
    {target}
  </button>
);

const HiddenSelect = ({
  options,
  lang,
}: {
  options: [string, { target: string; converter: string }[]][];
  lang: Lang;
}) => (
  // Hidden element which determines the format to convert the file too and the converter to use
  <select name="convert_to" aria-label={translate(lang, "convert.convertTo")} required hidden>
    <option selected disabled value="" safe>
      {translate(lang, "convert.convertTo")}
    </option>
    {options.map(([label, list]) => (
      <optgroup label={label}>
        {list.map(({ target, converter }) => (
          <option value={`${target},${converter}`} safe>
            {target}
          </option>
        ))}
      </optgroup>
    ))}
  </select>
);

export const TargetPicker = ({
  targets,
  lang,
}: {
  targets: Record<string, string[]>;
  lang: Lang;
}) => (
  <>
    <article class={popupClass}>
      {Object.entries(targets).map(([converter, list]) => (
        <article class={groupClass} data-converter={converter}>
          <GroupHeader>{converter}</GroupHeader>
          <ul class="convert_to_target flex flex-row flex-wrap gap-1.5">
            {list.map((target) => (
              <TargetButton target={target} converter={converter} />
            ))}
          </ul>
        </article>
      ))}
    </article>
    <HiddenSelect
      lang={lang}
      options={Object.entries(targets).map(([converter, list]) => [
        converter,
        list.map((target) => ({ target, converter })),
      ])}
    />
  </>
);

export const SimpleTargetPicker = ({
  groups,
  lang,
}: {
  groups: [Category, SimpleTarget[]][];
  lang: Lang;
}) => (
  <>
    <article class={popupClass}>
      {groups.length === 0 ? (
        <p class="p-4 text-sm text-neutral-500" safe>
          {translate(lang, "picker.none")}
        </p>
      ) : null}
      {groups.map(([category, list]) => {
        const popular = list.filter((t) => t.popular);
        const more = list.filter((t) => !t.popular);
        return (
          <article class={groupClass} data-converter={category}>
            <GroupHeader>{translate(lang, `category.${category}` as MessageKey)}</GroupHeader>
            {popular.length > 0 ? (
              <ul class="convert_to_target flex flex-row flex-wrap gap-1.5">
                {popular.map(({ target, converter }) => (
                  <TargetButton target={target} converter={converter} label={target} />
                ))}
              </ul>
            ) : null}
            {more.length > 0 ? (
              <details
                class="cx-more mt-2"
                open={popular.length === 0}
                data-cx-open={String(popular.length === 0)}
              >
                <summary
                  class="
                  cursor-pointer text-xs text-neutral-500 select-none
                  hover:text-accent-500
                "
                >
                  <span safe>{translate(lang, "picker.more", { count: more.length })}</span>
                </summary>
                <ul class="convert_to_target mt-2 flex flex-row flex-wrap gap-1.5">
                  {more.map(({ target, converter }) => (
                    <TargetButton target={target} converter={converter} label={target} />
                  ))}
                </ul>
              </details>
            ) : null}
          </article>
        );
      })}
    </article>
    <HiddenSelect
      lang={lang}
      options={groups.map(([category, list]) => [
        translate(lang, `category.${category}` as MessageKey),
        list,
      ])}
    />
  </>
);

export const EmptyTargetPicker = ({ lang }: { lang: Lang }) => (
  <>
    <article class={popupClass}>
      <p class="p-4 text-sm text-neutral-500" safe>
        {translate(lang, "picker.uploadFirst")}
      </p>
    </article>
    <HiddenSelect lang={lang} options={[]} />
  </>
);
