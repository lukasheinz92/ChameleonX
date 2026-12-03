// ChameleonX: browser side of the target picker (format + tool dropdowns) and of the
// "Output parameters" step. Imported by public/script.ts. The picker markup is replaced after
// each upload, so everything looks the elements up again when it runs.

import { findPresetTarget } from "../helpers/findPresetTarget";
import { ct } from "../i18n/client";
import { CRF_VIDEO, LOSSY_AUDIO, LOSSY_IMAGE } from "./options";

const formatSelect = () => document.getElementById("cx-format") as HTMLSelectElement | null;
const toolSelect = () => document.getElementById("cx-tool") as HTMLSelectElement | null;
const convertToField = () => document.querySelector<HTMLInputElement>("input[name='convert_to']");
const optionsStep = () => document.getElementById("cx-options");

/** Tools that apply each group of parameters (see src/chameleonx/options.ts). */
const TOOLS_WITH_OPTIONS: Record<string, string[]> = {
  audio: ["ffmpeg"],
  video: ["ffmpeg"],
  image: ["vips", "imagemagick", "graphicsmagick"],
};

/**
 * Shows the parameters that apply to the chosen format and tool; hides the step when none do.
 * Without a tool, any tool is assumed to support them.
 */
export function showOptionsFor(target: string, category: string, tool?: string): void {
  const root = optionsStep();
  if (!root) return;
  const supports = (kind: string) =>
    category === kind && (!tool || (TOOLS_WITH_OPTIONS[kind] ?? []).includes(tool));
  const kinds: Record<string, boolean> = {
    audio: supports("audio"),
    video: supports("video"),
    image: supports("image"),
  };
  const only: Record<string, boolean> = {
    "lossy-audio": LOSSY_AUDIO.has(target),
    "lossy-image": LOSSY_IMAGE.has(target),
    "crf-video": CRF_VIDEO.has(target),
  };

  let anyVisible = false;
  for (const section of Array.from(root.querySelectorAll<HTMLElement>("[data-cx-options]"))) {
    const visible = kinds[section.dataset.cxOptions ?? ""] ?? false;
    section.classList.toggle("hidden", !visible);
    section.classList.toggle("grid", visible);
    if (!visible) continue;
    for (const field of Array.from(section.querySelectorAll<HTMLElement>("[data-cx-only]"))) {
      const show = only[field.dataset.cxOnly ?? ""] ?? true;
      field.classList.toggle("hidden", !show);
      if (show) anyVisible = true;
    }
    if (section.querySelector("label:not([data-cx-only])")) anyVisible = true;
  }
  root.classList.toggle("hidden", !anyVisible);
}

/** JSON of the parameters in the visible part of the step ("" when nothing is set). */
export function collectOptions(): string {
  const root = optionsStep();
  if (!root || root.classList.contains("hidden")) return "";
  const options: Record<string, string> = {};
  for (const select of Array.from(root.querySelectorAll<HTMLSelectElement>("select"))) {
    if (select.closest(".hidden") || !select.value) continue;
    options[select.dataset.cxOption ?? ""] = select.value;
  }
  return Object.keys(options).length > 0 ? JSON.stringify(options) : "";
}

/** Updates the parameters step for the current format and tool. */
const refreshOptions = (): void => {
  const formats = formatSelect();
  const option = formats && Array.from(formats.options).find((o) => o.value === formats.value);
  if (!option?.value) return showOptionsFor("", "");
  showOptionsFor(option.value, option.dataset.category ?? "", toolSelect()?.value ?? "");
};

const writeValue = (): boolean => {
  const format = formatSelect()?.value ?? "";
  const tool = toolSelect()?.value ?? "";
  const field = convertToField();
  const value = format && tool ? `${format},${tool}` : "";
  if (field) field.value = value;
  return value !== "";
};

/** Fills the tool dropdown for the chosen format; the recommended tool comes first. */
function formatChosen(preferredTool?: string | null): boolean {
  const formats = formatSelect();
  const tools = toolSelect();
  const option = formats && Array.from(formats.options).find((o) => o.value === formats.value);
  if (!formats || !tools || !option?.value) return writeValue();

  const names = (option.dataset.tools ?? "").split(",").filter(Boolean);
  tools.replaceChildren(
    ...names.map((name, index) => {
      const el = document.createElement("option");
      el.value = name;
      el.textContent =
        index === 0 && names.length > 1 ? `${name} (${ct("picker.recommended")})` : name;
      return el;
    }),
  );
  tools.value = preferredTool && names.includes(preferredTool) ? preferredTool : (names[0] ?? "");
  tools.disabled = names.length === 0;
  refreshOptions();
  return writeValue();
}

/**
 * Wires the dropdowns of the current picker. `onChange(true)` once a format and tool are set.
 * Applies ?to=<format>&converter=<tool> when given.
 */
export function initFormatPicker(
  onChange: (selected: boolean) => void,
  presetTo?: string | null,
  presetConverter?: string | null,
): void {
  const formats = formatSelect();
  const tools = toolSelect();
  if (!formats || !tools) return;
  showOptionsFor("", ""); // a new picker: no format chosen yet

  formats.addEventListener("change", () => onChange(formatChosen()));
  tools.addEventListener("change", () => {
    refreshOptions();
    onChange(writeValue());
  });

  if (presetTo) {
    const candidates = Array.from(formats.options)
      .filter((o) => o.value)
      .flatMap((o) =>
        (o.dataset.tools ?? "")
          .split(",")
          .filter(Boolean)
          .map((tool) => ({ target: o.value, converter: tool, value: `${o.value},${tool}` })),
      );
    const match =
      findPresetTarget(candidates, presetTo, presetConverter ?? null) ??
      findPresetTarget(candidates, presetTo, null);
    if (match) {
      formats.value = match.target;
      onChange(formatChosen(match.converter));
    }
  }
}
