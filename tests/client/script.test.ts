import { afterEach, describe, expect, test } from "bun:test";

import { type ClientEnv, setupClient } from "./dom";

let env: ClientEnv;
afterEach(() => env.teardown());

const page = `
  <h1>Convert</h1>
  <div id="dropzone"></div>
  <form action="/convert" method="post">
    <input type="hidden" name="file_names" />
    <input type="file" multiple />
    <table><tbody id="file-list"></tbody></table>
    <div class="select_container"></div>
    <input type="submit" value="Convert" disabled />
  </form>`;

// ChameleonX: a format dropdown and a tool dropdown instead of upstream's search popup
const fragment = `
  <div class="cx-picker">
    <select id="cx-format">
      <option value="" selected disabled>Choose a format…</option>
      <optgroup label="Audio">
        <option value="mp3" data-category="audio" data-tools="ffmpeg">mp3</option>
        <option value="wav" data-category="audio" data-tools="ffmpeg,other">wav</option>
      </optgroup>
    </select>
    <select id="cx-tool" disabled><option value="">—</option></select>
    <input type="hidden" name="convert_to" value="" />
  </div>`;

const submit = () => document.querySelector<HTMLInputElement>("input[type='submit']")!;
const dropFile = (name: string) => {
  const event = new Event("drop", { cancelable: true }) as Event & { dataTransfer: unknown };
  event.dataTransfer = { files: [new File(["x"], name)] };
  document.getElementById("dropzone")!.dispatchEvent(event);
};
const settle = () => Bun.sleep(10);
const formatSelect = () => document.querySelector<HTMLSelectElement>("#cx-format")!;
const toolSelect = () => document.querySelector<HTMLSelectElement>("#cx-tool")!;
const convertTo = () => document.querySelector<HTMLInputElement>("input[name=convert_to]")!.value;
const pick = (format: string, tool?: string) => {
  formatSelect().value = format;
  formatSelect().dispatchEvent(new Event("change"));
  if (tool) {
    toolSelect().value = tool;
    toolSelect().dispatchEvent(new Event("change"));
  }
};

async function start(url = "http://localhost/") {
  env = setupClient(page, url);
  env.respondWith(fragment);
  await env.load("script.ts");
}

describe("script.ts", () => {
  test("dropping a file adds a row, sets the title and requests the converters", async () => {
    await start();
    dropFile("song.wav");
    await settle();

    expect(document.querySelector("h1")!.textContent).toBe("Convert .wav");
    expect(document.querySelector("#file-list td")!.textContent).toBe("song.wav");
    expect(document.querySelector("input[type=file]")!.getAttribute("accept")).toBe(".wav");
    expect(env.fetchCalls).toHaveLength(1);
    expect(env.fetchCalls[0]!.url).toEndWith("/conversions");
    expect(JSON.parse(env.fetchCalls[0]!.body!)).toEqual({
      fileType: "wav",
      fileName: "song.wav",
    });
    expect(formatSelect().querySelectorAll("option:not([value=''])")).toHaveLength(2);
  });

  test("passes the full file name so compound extensions can be resolved by the server", async () => {
    await start();
    dropFile("scan.nii.gz");
    await settle();

    expect(JSON.parse(env.fetchCalls[0]!.body!)).toEqual({
      fileType: "gz",
      fileName: "scan.nii.gz",
    });
  });

  test("renders file names as text, never as HTML", async () => {
    await start();
    dropFile("<img src=x onerror=alert(1)>.txt");
    await settle();

    expect(document.querySelector("#file-list img")).toBeNull();
    expect(document.querySelector("#file-list td")!.textContent).toBe(
      "<img src=x onerror=alert(1)>.txt",
    );
  });

  test("uploads the file via XHR and keeps Convert disabled until a format is chosen", async () => {
    await start();
    dropFile("song.wav");
    await settle();

    expect(env.xhrs).toHaveLength(1);
    expect(env.xhrs[0]).toMatchObject({ method: "POST", url: "/upload", sent: true });
    expect(submit().disabled).toBe(true);
    expect(submit().value).toBe("Uploading...");

    env.xhrs[0]!.responseText = JSON.stringify({ message: "ok" });
    env.xhrs[0]!.onload!();
    expect(document.querySelector("#file-list progress")).toBeNull();
    expect(submit().disabled).toBe(true);

    pick("mp3");
    expect(submit().disabled).toBe(false);
    expect(toolSelect().value).toBe("ffmpeg");
    expect(convertTo()).toBe("mp3,ffmpeg");
  });

  test("writes the file names into the form on submit", async () => {
    await start();
    dropFile("a.wav");
    await settle();

    document.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));

    expect(document.querySelector<HTMLInputElement>("input[name=file_names]")!.value).toBe(
      JSON.stringify(["a.wav"]),
    );
  });

  test("removing the last file resets the page and tells the server", async () => {
    await start();
    dropFile("a.wav");
    await settle();
    env.respondWith({ message: "File deleted successfully." });

    document.querySelector<HTMLButtonElement>("#file-list button")!.click();
    await settle();

    expect(document.querySelectorAll("#file-list tr")).toHaveLength(0);
    expect(document.querySelector("h1")!.textContent).toBe("Convert ");
    expect(document.querySelector("input[type=file]")!.hasAttribute("accept")).toBe(false);
    expect(env.fetchCalls.at(-1)!.url).toEndWith("/delete");
    expect(JSON.parse(env.fetchCalls.at(-1)!.body!)).toEqual({ filename: "a.wav" });
  });

  describe("pre-selection via URL parameters", () => {
    test("selects the target of the requested converter", async () => {
      await start("http://localhost/?to=wav&converter=other");
      dropFile("a.mp3");
      await settle();

      expect(convertTo()).toBe("wav,other");
      expect(formatSelect().value).toBe("wav");
      expect(toolSelect().value).toBe("other");
    });

    test("falls back to the first converter offering the format", async () => {
      await start("http://localhost/?to=wav");
      dropFile("a.mp3");
      await settle();

      expect(convertTo()).toBe("wav,ffmpeg");
    });

    test("ignores unknown formats", async () => {
      await start("http://localhost/?to=flac");
      dropFile("a.mp3");
      await settle();

      expect(convertTo()).toBe("");
      expect(formatSelect().value).toBe("");
    });
  });

  describe("drop zone", () => {
    test("highlights while dragging over and clears on leave or drop", async () => {
      await start();
      const zone = document.getElementById("dropzone")!;

      zone.dispatchEvent(new Event("dragover", { cancelable: true }));
      expect(zone.classList.contains("dragover")).toBe(true);
      zone.dispatchEvent(new Event("dragleave"));
      expect(zone.classList.contains("dragover")).toBe(false);

      zone.dispatchEvent(new Event("dragover", { cancelable: true }));
      dropFile("a.wav");
      expect(zone.classList.contains("dragover")).toBe(false);
    });

    test("warns and ignores drops without files", async () => {
      await start();
      const event = new Event("drop", { cancelable: true }) as Event & { dataTransfer: unknown };
      event.dataTransfer = { files: [] };
      document.getElementById("dropzone")!.dispatchEvent(event);
      await settle();

      expect(env.console.warnings).toEqual([
        "No files dropped — likely a URL or unsupported source.",
      ]);
      expect(env.fetchCalls).toEqual([]);
    });

    test("accepts several files but asks for converters only once", async () => {
      await start();
      dropFile("a.wav");
      dropFile("b.wav");
      await settle();

      expect(document.querySelectorAll("#file-list tr")).toHaveLength(2);
      expect(env.fetchCalls).toHaveLength(1);
      expect(env.xhrs).toHaveLength(2);
    });
  });

  test("handles files picked through the file input", async () => {
    await start();
    const input = document.querySelector<HTMLInputElement>("input[type=file]")!;
    Object.defineProperty(input, "files", { value: [new File(["x"], "pick.wav")] });
    input.dispatchEvent(new Event("change"));
    await settle();

    expect(document.querySelector("#file-list td")!.textContent).toBe("pick.wav");
  });

  describe("format and tool dropdowns", () => {
    test("lists the tools for the chosen format, recommended first and preselected", async () => {
      await start();
      dropFile("a.mp3");
      await settle();
      expect(toolSelect().disabled).toBe(true);

      pick("wav");

      expect(toolSelect().disabled).toBe(false);
      expect(Array.from(toolSelect().options).map((o) => o.textContent)).toEqual([
        "ffmpeg (recommended)",
        "other",
      ]);
      expect(convertTo()).toBe("wav,ffmpeg");
    });

    test("changing the tool changes the conversion", async () => {
      await start();
      dropFile("a.mp3");
      await settle();
      env.xhrs[0]!.responseText = "{}";
      env.xhrs[0]!.onload!();

      pick("wav", "other");

      expect(convertTo()).toBe("wav,other");
      expect(submit().disabled).toBe(false);
    });

    test("keeps Convert disabled while the upload is running", async () => {
      await start();
      dropFile("a.mp3");
      await settle();

      pick("wav");

      expect(submit().disabled).toBe(true);
    });
  });

  describe("upload", () => {
    test("shows the upload progress in the file row", async () => {
      await start();
      dropFile("a.wav");
      await settle();

      env.xhrs[0]!.upload.onprogress!({ loaded: 25, total: 100 } as ProgressEvent);

      expect(document.querySelector("progress")!.value).toBe(25);
      expect(env.console.logs).toContain("upload progress (a.wav): 25");
    });

    test("warns about an unreadable upload response", async () => {
      await start();
      dropFile("a.wav");
      await settle();

      env.xhrs[0]!.responseText = "<html>";
      env.xhrs[0]!.onload!();

      expect(env.console.warnings).toEqual(["Failed to parse upload response: <html>"]);
    });

    test("logs a failed upload", async () => {
      await start();
      dropFile("a.wav");
      await settle();

      env.xhrs[0]!.onerror!();

      expect(env.console.logs).toContain("Upload failed");
    });

    test("drops a failed upload and keeps Convert disabled even with a preselected format", async () => {
      await start("http://localhost/?to=mp3");
      dropFile("a.wav");
      await settle();

      env.xhrs[0]!.onerror!();
      dropFile("b.wav");
      env.xhrs[1]!.onerror!();

      expect(document.querySelectorAll("#file-list tr")).toHaveLength(0);
      expect(submit().disabled).toBe(true);
      expect(submit().value).toBe("Convert");
    });

    test("only submits files that were uploaded successfully", async () => {
      await start("http://localhost/?to=mp3");
      dropFile("a.wav");
      dropFile("b.wav");
      await settle();

      env.xhrs[0]!.responseText = "{}";
      env.xhrs[0]!.onload!();
      env.xhrs[1]!.onerror!();
      document.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));

      expect(submit().disabled).toBe(false);
      expect(document.querySelectorAll("#file-list td:first-child")).toHaveLength(1);
      expect(document.querySelector<HTMLInputElement>("input[name=file_names]")!.value).toBe(
        JSON.stringify(["a.wav"]),
      );
    });

    test("treats an HTTP error response as a failed upload", async () => {
      await start("http://localhost/?to=mp3");
      dropFile("a.wav");
      await settle();

      env.xhrs[0]!.status = 500;
      env.xhrs[0]!.responseText = JSON.stringify({ message: "boom" });
      env.xhrs[0]!.onload!();

      expect(document.querySelectorAll("#file-list tr")).toHaveLength(0);
      expect(submit().disabled).toBe(true);
      expect(submit().value).toBe("Convert");
    });

    test("does not leave the file stuck in uploading when the response is unreadable", async () => {
      await start("http://localhost/?to=mp3");
      dropFile("a.wav");
      await settle();

      env.xhrs[0]!.responseText = "<html>";
      env.xhrs[0]!.onload!();

      expect(document.querySelectorAll("#file-list tr")).toHaveLength(0);
      expect(submit().value).toBe("Convert");
    });

    test("forgets the selected format when the last file is removed", async () => {
      await start();
      dropFile("a.wav");
      await settle();
      env.xhrs[0]!.responseText = "{}";
      env.xhrs[0]!.onload!();
      pick("mp3");
      env.respondWith({ message: "File deleted successfully." });
      document.querySelector<HTMLButtonElement>("#file-list button")!.click();
      await settle();

      dropFile("b.wav");
      env.xhrs[1]!.responseText = "{}";
      env.xhrs[1]!.onload!();

      expect(submit().disabled).toBe(true);
    });

    test("pre-selects the format right away when the upload finished before the converters arrived", async () => {
      await start("http://localhost/?to=mp3");
      dropFile("a.wav");
      env.xhrs[0]!.responseText = "{}";
      env.xhrs[0]!.onload!();
      await settle();

      expect(submit().disabled).toBe(false);
    });

    test("enables Convert after the upload when a format is already selected", async () => {
      await start("http://localhost/?to=mp3");
      dropFile("a.wav");
      await settle();
      expect(submit().disabled).toBe(true);

      env.xhrs[0]!.responseText = "{}";
      env.xhrs[0]!.onload!();

      expect(submit().disabled).toBe(false);
      expect(submit().value).toBe("Convert");
    });
  });
});
