// The popup of target formats and the hidden <select> it drives (see public/script.ts).
// Rendered on the convert page for all converters and by POST /conversions for one file type.

import { type Lang, translate } from "../i18n/messages";

export const TargetPicker = ({
  targets,
  lang,
}: {
  targets: Record<string, string[]>;
  lang: Lang;
}) => (
  <>
    <article
      class={`
        convert_to_popup absolute z-30 mt-2 hidden max-h-[55vh] w-full flex-col overflow-x-hidden
        overflow-y-auto rounded-2xl border border-neutral-700 bg-neutral-950 shadow-2xl
        sm:max-h-[45vh]
      `}
    >
      {Object.entries(targets).map(([converter, list]) => (
        <article
          class="
            convert_to_group flex w-full flex-col border-b border-neutral-700/70 p-4
            last:border-b-0
          "
          data-converter={converter}
        >
          <header
            class="mb-2 w-full text-xs font-semibold tracking-wider text-neutral-500 uppercase"
            safe
          >
            {converter}
          </header>
          <ul class="convert_to_target flex flex-row flex-wrap gap-1.5">
            {list.map((target) => (
              <button
                // https://stackoverflow.com/questions/121499/when-a-blur-event-occurs-how-can-i-find-out-which-element-focus-went-to#comment82388679_33325953
                tabindex={0}
                class={`
                  target cursor-pointer rounded-lg border border-neutral-700 bg-neutral-900 px-2.5
                  py-1 font-mono text-sm text-neutral-200 transition-colors
                  hover:border-accent-500 hover:bg-accent-500/10 hover:text-accent-600
                  focus-visible:border-accent-500
                `}
                data-value={`${target},${converter}`}
                data-target={target}
                data-converter={converter}
                type="button"
                safe
              >
                {target}
              </button>
            ))}
          </ul>
        </article>
      ))}
    </article>

    {/* Hidden element which determines the format to convert the file too and the converter to use */}
    <select name="convert_to" aria-label={translate(lang, "convert.convertTo")} required hidden>
      <option selected disabled value="" safe>
        {translate(lang, "convert.convertTo")}
      </option>
      {Object.entries(targets).map(([converter, list]) => (
        <optgroup label={converter}>
          {list.map((target) => (
            <option value={`${target},${converter}`} safe>
              {target}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  </>
);
