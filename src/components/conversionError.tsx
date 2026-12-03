// ChameleonX: why a conversion failed, under the "Failed" badge on the results page
// (stored by src/chameleonx/errors.ts).
import { getError } from "../chameleonx/errors";
import { type Lang, type MessageKey, translate } from "../i18n/messages";

/** A plain-language hint for errors that are common and have a clear fix. */
function hintFor(message: string): MessageKey | undefined {
  if (/Encoder not found|encoder .* (is probably )?disabled|Unknown encoder/i.test(message))
    return "error.hint.noEncoder";
  if (/Invalid data found|could not find codec parameters|moov atom not found/i.test(message))
    return "error.hint.badInput";
  return undefined;
}

export const ConversionError = ({ outputPath, lang }: { outputPath: string; lang: Lang }) => {
  const message = getError(outputPath);
  if (!message) return null;
  const hint = hintFor(message);
  return (
    <details class="cx-error mt-2">
      <summary
        class="
          cursor-pointer text-xs font-medium text-red-700 select-none
          hover:underline
          dark:text-red-300
        "
        safe
      >
        {translate(lang, "error.show")}
      </summary>
      {hint ? (
        <p class="mt-2 max-w-md text-sm text-neutral-300" safe>
          {translate(lang, hint)}
        </p>
      ) : null}
      <pre
        class="
          mt-2 max-h-64 max-w-[70vw] overflow-auto rounded-lg border border-neutral-700
          bg-neutral-950 p-3 text-xs whitespace-pre-wrap text-neutral-300
          sm:max-w-xl
        "
        safe
      >
        {message}
      </pre>
    </details>
  );
};
