// ChameleonX: the "Output parameters" step in public/script.ts.
import { afterEach, describe, expect, test } from "bun:test";

import { type ClientEnv, setupClient } from "../client/dom";

let env: ClientEnv;
afterEach(() => env.teardown());

const page = `
  <h1>Convert</h1>
  <div id="dropzone"></div>
  <form action="/convert" method="post">
    <input type="hidden" name="file_names" />
    <input type="hidden" name="options" />
    <input type="file" multiple />
    <table><tbody id="file-list"></tbody></table>
    <div class="select_container"></div>
    <article id="cx-options" class="hidden">
      <div class="hidden" data-cx-options="audio">
        <label data-cx-only="lossy-audio"><select data-cx-option="audioBitrate">
          <option value="">Automatic</option><option value="320">320 kbps</option></select></label>
        <label><select data-cx-option="audioChannels">
          <option value="">Automatic</option><option value="1">Mono</option></select></label>
      </div>
      <div class="hidden" data-cx-options="image">
        <label><select data-cx-option="imageMaxSize">
          <option value="">Automatic</option><option value="512">512 px</option></select></label>
      </div>
    </article>
    <input type="submit" value="Convert" disabled />
  </form>`;

const fragment = `
  <div class="cx-picker">
    <select id="cx-format">
      <option value="" selected disabled>Choose a format…</option>
      <optgroup label="Audio">
        <option value="mp3" data-category="audio" data-tools="ffmpeg">mp3</option>
        <option value="flac" data-category="audio" data-tools="ffmpeg">flac</option>
        <option value="ogg" data-category="audio" data-tools="ffmpeg,sox">ogg</option>
      </optgroup>
      <optgroup label="Data">
        <option value="json" data-category="data" data-tools="dasel">json</option>
      </optgroup>
    </select>
    <select id="cx-tool" disabled><option value="">—</option></select>
    <input type="hidden" name="convert_to" value="" />
  </div>`;

const dropFile = (name: string) => {
  const event = new Event("drop", { cancelable: true }) as Event & { dataTransfer: unknown };
  event.dataTransfer = { files: [new File(["x"], name)] };
  document.getElementById("dropzone")!.dispatchEvent(event);
};
const settle = () => Bun.sleep(10);
const step = () => document.getElementById("cx-options")!;
const field = (name: string) =>
  document.querySelector<HTMLSelectElement>(`select[data-cx-option='${name}']`)!;
const pick = (format: string) => {
  const select = document.querySelector<HTMLSelectElement>("#cx-format")!;
  select.value = format;
  select.dispatchEvent(new Event("change"));
};
const submitForm = () =>
  document.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
const sentOptions = () => document.querySelector<HTMLInputElement>("input[name=options]")!.value;

async function start() {
  env = setupClient(page);
  env.respondWith(fragment);
  await env.load("script.ts");
  dropFile("song.wav");
  await settle();
}

describe("output parameters", () => {
  test("stay hidden until a format is chosen", async () => {
    await start();
    expect(step().classList.contains("hidden")).toBe(true);
  });

  test("show the audio parameters for mp3 and send them on submit", async () => {
    await start();
    pick("mp3");

    expect(step().classList.contains("hidden")).toBe(false);
    expect(field("audioBitrate").closest("label")!.classList.contains("hidden")).toBe(false);

    field("audioBitrate").value = "320";
    field("audioChannels").value = "1";
    submitForm();

    expect(JSON.parse(sentOptions())).toEqual({ audioBitrate: "320", audioChannels: "1" });
  });

  test("hide the bitrate for lossless targets and leave it out", async () => {
    await start();
    field("audioBitrate").value = "320";
    pick("flac");

    expect(field("audioBitrate").closest("label")!.classList.contains("hidden")).toBe(true);
    submitForm();
    expect(sentOptions()).toBe("");
  });

  test("hide parameters the chosen tool does not apply", async () => {
    await start();
    pick("ogg");
    expect(step().classList.contains("hidden")).toBe(false);

    const tool = document.querySelector<HTMLSelectElement>("#cx-tool")!;
    tool.value = "sox";
    tool.dispatchEvent(new Event("change"));

    expect(step().classList.contains("hidden")).toBe(true);
    submitForm();
    expect(sentOptions()).toBe("");
  });

  test("hide the whole step for formats without parameters", async () => {
    await start();
    pick("mp3");
    pick("json");

    expect(step().classList.contains("hidden")).toBe(true);
    submitForm();
    expect(sentOptions()).toBe("");
  });
});

describe("tool dropdown", () => {
  const toolLabels = () =>
    Array.from(document.querySelectorAll<HTMLOptionElement>("#cx-tool option")).map(
      (o) => o.textContent,
    );

  test("marks the recommended tool only when there is a choice", async () => {
    await start();
    pick("mp3");
    expect(toolLabels()).toEqual(["ffmpeg"]);
    pick("ogg");
    expect(toolLabels()).toEqual(["ffmpeg (recommended)", "sox"]);
  });
});

describe("format panel (chips in rows)", () => {
  const audio = (target: string, popular: boolean, converters = ["ffmpeg"]) => ({
    target,
    converter: converters[0]!,
    converters,
    popular,
  });

  async function startWithPanel() {
    const { TargetPicker } = await import("../../src/components/targetPicker");
    env = setupClient(page);
    env.respondWith(
      String(
        TargetPicker({
          groups: [["audio", [audio("mp3", true), audio("flac", true), audio("opus", false)]]],
          lang: "en",
        }),
      ),
    );
    await env.load("script.ts");
    dropFile("song.wav");
    await settle();
  }
  const button = () => document.querySelector<HTMLButtonElement>("#cx-format-button")!;
  const panel = () => document.getElementById("cx-format-panel")!;
  const chip = (value: string) =>
    document.querySelector<HTMLButtonElement>(`.cx-chip[data-value='${value}']`)!;
  const convertTo = () => document.querySelector<HTMLInputElement>("input[name=convert_to]")!;

  test("opens on click and picking a chip sets the format and the tool", async () => {
    await startWithPanel();
    expect(panel().classList.contains("hidden")).toBe(true);

    button().click();
    expect(panel().classList.contains("hidden")).toBe(false);
    expect(button().getAttribute("aria-expanded")).toBe("true");

    chip("mp3").click();
    expect(panel().classList.contains("hidden")).toBe(true);
    expect(convertTo().value).toBe("mp3,ffmpeg");
    expect(button().textContent).toContain("mp3");
    expect(chip("mp3").getAttribute("aria-pressed")).toBe("true");
    expect(step().classList.contains("hidden")).toBe(false);
  });

  test("the filter shows matching formats, also the folded ones, and Enter picks the first", async () => {
    await startWithPanel();
    button().click();
    const filter = document.querySelector<HTMLInputElement>("#cx-format-filter")!;
    filter.value = "op";
    filter.dispatchEvent(new Event("input"));

    expect(chip("mp3").closest("li")!.classList.contains("hidden")).toBe(true);
    expect(chip("opus").closest("details")!.open).toBe(true);

    filter.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", cancelable: true }));
    expect(convertTo().value).toBe("opus,ffmpeg");
  });

  test("closes on Escape and on a click outside", async () => {
    await startWithPanel();
    button().click();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(panel().classList.contains("hidden")).toBe(true);

    button().click();
    document.querySelector("h1")!.click();
    expect(panel().classList.contains("hidden")).toBe(true);
  });
});
