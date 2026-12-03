// ChameleonX: browser side of the target picker and the conversion settings panel.
// Imported by public/script.ts; everything works on whatever markup is currently in the page,
// because the picker is replaced after each upload.

import { ct } from "../i18n/client";
import { CRF_VIDEO, LOSSY_AUDIO, LOSSY_IMAGE } from "./options";

/** Text shown in the search field after picking a target. */
export function targetLabel(button: HTMLElement): string {
  const { label, target = "", converter = "" } = button.dataset;
  return label ?? `${target} ${ct("convert.using")} ${converter}`;
}

const panel = () => document.getElementById("cx-options");

/** Shows the settings that apply to the picked target, hides the rest. */
export function showOptionsFor(target: string, category: string): void {
  const root = panel();
  if (!root) return;
  const kinds: Record<string, boolean> = {
    audio: category === "audio",
    video: category === "video",
    image: category === "image",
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

/** Called when a target button is picked (click or ?to= preset). */
export function targetPicked(button: HTMLElement | null | undefined): void {
  if (!button) return;
  showOptionsFor(button.dataset.target ?? "", button.dataset.category ?? "");
  // close the list so it does not cover the settings below it
  const popup = button.closest<HTMLElement>(".convert_to_popup");
  popup?.classList.add("hidden");
  popup?.classList.remove("flex");
}

/** Finds the picker button for a "target,converter" value. */
export function buttonFor(value: string): HTMLElement | undefined {
  return Array.from(document.querySelectorAll<HTMLElement>(".target")).find(
    (el) => el.dataset.value === value,
  );
}

/** JSON of the settings in the visible part of the panel ("" when nothing is set). */
export function collectOptions(): string {
  const root = panel();
  if (!root || root.classList.contains("hidden")) return "";
  const options: Record<string, string> = {};
  for (const select of Array.from(root.querySelectorAll<HTMLSelectElement>("select"))) {
    const hidden = select.closest(".hidden");
    if (hidden || !select.value) continue;
    options[select.dataset.cxOption ?? ""] = select.value;
  }
  return Object.keys(options).length > 0 ? JSON.stringify(options) : "";
}

/**
 * Keeps the picker usable: opens freshly loaded formats while the search field is focused and,
 * while searching, opens the collapsed "more formats" lists so matches are visible.
 */
export function initPickerSearch(): void {
  // The formats arrive after the upload; if the search field already has focus, its "focus"
  // handler will not run again, so open the new list here.
  const container = document.querySelector(".select_container");
  if (container && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      const search = document.querySelector<HTMLInputElement>("input[name='convert_to_search']");
      const popup = container.querySelector<HTMLElement>(".convert_to_popup");
      if (search && popup && document.activeElement === search) {
        popup.classList.remove("hidden");
        popup.classList.add("flex");
      }
    }).observe(container, { childList: true });
  }

  document.addEventListener("input", (event) => {
    const input = event.target as HTMLInputElement | null;
    if (input?.name !== "convert_to_search") return;
    const searching = input.value.trim() !== "";
    for (const details of Array.from(
      document.querySelectorAll<HTMLDetailsElement>("details.cx-more"),
    )) {
      if (searching) details.open = true;
      else details.open = details.dataset.cxOpen === "true";
    }
  });
}
