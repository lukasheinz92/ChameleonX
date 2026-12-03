// ChameleonX: the simple picker and the conversion settings in public/script.ts.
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
    <input name="convert_to_search" />
    <div class="select_container"><div class="convert_to_popup hidden"></div></div>
    <div id="cx-options" class="hidden">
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
    </div>
    <input type="submit" value="Convert" disabled />
  </form>`;

const fragment = `
  <article class="convert_to_popup hidden">
    <article class="convert_to_group flex" data-converter="audio">
      <button class="target" type="button" data-value="mp3,ffmpeg" data-target="mp3"
        data-converter="ffmpeg" data-category="audio" data-label="mp3">mp3</button>
      <details class="cx-more" data-cx-open="false">
        <button class="target" type="button" data-value="flac,ffmpeg" data-target="flac"
          data-converter="ffmpeg" data-category="audio" data-label="flac">flac</button>
      </details>
    </article>
  </article>
  <select name="convert_to"><option value="">Convert to</option>
    <option value="mp3,ffmpeg">mp3</option><option value="flac,ffmpeg">flac</option>
  </select>`;

const dropFile = (name: string) => {
  const event = new Event("drop", { cancelable: true }) as Event & { dataTransfer: unknown };
  event.dataTransfer = { files: [new File(["x"], name)] };
  document.getElementById("dropzone")!.dispatchEvent(event);
};
const settle = () => Bun.sleep(10);
const panel = () => document.getElementById("cx-options")!;
const field = (name: string) =>
  document.querySelector<HTMLSelectElement>(`select[data-cx-option='${name}']`)!;

async function start() {
  env = setupClient(page);
  env.respondWith(fragment);
  await env.load("script.ts");
  dropFile("song.wav");
  await settle();
}

describe("simple picker and conversion settings", () => {
  test("shows the format alone, without the converter", async () => {
    await start();
    document.querySelector<HTMLElement>(".target[data-value='mp3,ffmpeg']")!.click();

    expect(document.querySelector<HTMLInputElement>("input[name=convert_to_search]")!.value).toBe(
      "mp3",
    );
  });

  test("shows the audio settings and sends them on submit", async () => {
    await start();
    document.querySelector<HTMLElement>(".target[data-value='mp3,ffmpeg']")!.click();

    expect(panel().classList.contains("hidden")).toBe(false);
    expect(field("audioBitrate").closest("[data-cx-options]")!.classList).not.toContain("hidden");

    field("audioBitrate").value = "320";
    field("audioChannels").value = "1";
    document.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));

    expect(
      JSON.parse(document.querySelector<HTMLInputElement>("input[name=options]")!.value),
    ).toEqual({ audioBitrate: "320", audioChannels: "1" });
  });

  test("hides the bitrate for lossless targets and leaves it out", async () => {
    await start();
    field("audioBitrate").value = "320";
    document.querySelector<HTMLElement>(".target[data-value='flac,ffmpeg']")!.click();

    expect(field("audioBitrate").closest("label")!.classList.contains("hidden")).toBe(true);
    document.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(document.querySelector<HTMLInputElement>("input[name=options]")!.value).toBe("");
  });

  test("opens the collapsed formats while searching", async () => {
    await start();
    const search = document.querySelector<HTMLInputElement>("input[name=convert_to_search]")!;
    const details = document.querySelector<HTMLDetailsElement>("details.cx-more")!;

    search.value = "fla";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    expect(details.open).toBe(true);

    search.value = "";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    expect(details.open).toBe(false);
  });
});
