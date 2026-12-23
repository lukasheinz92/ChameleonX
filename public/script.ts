// Clientside application logic — migrated from script.js with full TypeScript types.
// Uses @elysiajs/eden for type-safe API calls instead of raw fetch().

import { edenFetch } from "@elysiajs/eden";

import type { App } from "../src";
import { collectOptions, initFormatPicker } from "../src/chameleonx/pickerClient";
import { ct } from "../src/i18n/client";

// ── State ──────────────────────────────────────────────────────────────────────
let fileType: string | null = null;
const fileNames: string[] = [];
let pendingFiles = 0;
let formatSelected = false;

const urlParams = new URLSearchParams(window.location.search);
const defaultTo = urlParams.get("to");
const defaultConverter = urlParams.get("converter");

// ── DOM refs (guarded by type assertions) ──────────────────────────────────────
const webroot = document.querySelector<HTMLMetaElement>("meta[name='webroot']")!.content;
const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]')!;
const dropZone = document.getElementById("dropzone") as HTMLDivElement;
const convertButton = document.querySelector<HTMLInputElement>("input[type='submit']")!;
const selectContainer = document.querySelector<HTMLDivElement>("form .select_container")!;
const formConvert = document.querySelector<HTMLFormElement>(`form[action='${webroot}/convert']`)!;

// ── Typed Eden client ──────────────────────────────────────────────────────────
// Created from the app type, not at runtime — elysia is stripped by `bun build -e elysia`.
const api = edenFetch<App>(webroot);

// ── Route helpers (typed via @elysiajs/eden inference from App) ────────────────
async function postConversions(body: { fileType: string; fileName: string }): Promise<string> {
  const res = await api("/conversions", { method: "POST", body, headers: {} });
  if (res.error) throw new Error(`POST /conversions failed: ${JSON.stringify(res.error)}`);
  return res.data;
}

async function postDelete(body: { filename: string }): Promise<unknown> {
  const res = await api("/delete", { method: "POST", body, headers: {} });
  if (res.error) throw new Error(`POST /delete failed: ${JSON.stringify(res.error)}`);
  return res.data;
}

// ── Drag-and-drop ──────────────────────────────────────────────────────────────
dropZone.addEventListener("dragover", (e: DragEvent) => {
  e.preventDefault();
  dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragover");
});

const handleDrop = (e: DragEvent) => {
  e.preventDefault();
  dropZone.classList.remove("dragover");

  const files = e.dataTransfer?.files ?? new DataTransfer().files;

  if (files.length === 0) {
    console.warn("No files dropped — likely a URL or unsupported source.");
    return;
  }

  for (const file of Array.from(files)) {
    console.log("Handling dropped file:", file.name);
    handleFile(file);
  }
};

dropZone.addEventListener("drop", handleDrop);

// ── File handling ──────────────────────────────────────────────────────────────
interface ExtendedFile extends File {
  htmlRow: HTMLTableRowElement;
}

function createFileRow(file: File): HTMLTableRowElement {
  const row = document.createElement("tr");

  // Filename cell (text only, no HTML injection)
  const nameCell = document.createElement("td");
  nameCell.textContent = file.name;

  // Progress cell
  const progressCell = document.createElement("td");
  const progress = document.createElement("progress");
  progress.setAttribute("max", "100");
  progress.className = "progress-bar";
  progressCell.appendChild(progress);

  // Size cell
  const sizeCell = document.createElement("td");
  sizeCell.textContent = `${(file.size / 1024).toFixed(2)} kB`;

  // Remove button cell
  const removeCell = document.createElement("td");
  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.className = "text-accent-500 hover:underline";
  removeBtn.textContent = ct("convert.remove");
  removeBtn.addEventListener("click", () => deleteRow(removeBtn));
  removeCell.appendChild(removeBtn);

  row.appendChild(nameCell);
  row.appendChild(progressCell);
  row.appendChild(sizeCell);
  row.appendChild(removeCell);

  return row;
}

function handleFile(file: File): void {
  const fileList = document.querySelector<HTMLTableElement>("#file-list")!;

  const row = createFileRow(file);

  if (!fileType) {
    const extension = file.name.split(".").pop() ?? "";
    fileType = extension;
    fileInput.setAttribute("accept", `.${fileType}`);
    setTitle();

    postConversions({ fileType: extension, fileName: file.name })
      .then((html) => {
        // SECURE: server-rendered HTML fragment from trusted /conversions endpoint (no user input)
        selectContainer.innerHTML = html;
        updateSearchBar();
      })
      .catch(console.error);
  }

  fileList.appendChild(row);
  (file as ExtendedFile).htmlRow = row;
  fileNames.push(file.name);
  uploadFile(file);
}

// ── Format selection ───────────────────────────────────────────────────────────
// ChameleonX: an output-format dropdown and a tool dropdown (src/chameleonx/pickerClient.ts)
// replace upstream's search popup.
const formatChanged = (selected: boolean): void => {
  formatSelected = selected;
  convertButton.disabled = !(selected && pendingFiles === 0 && fileNames.length > 0);
};

// Pre-selection via ?to=<format>&converter=<name> happens in initFormatPicker.
const updateSearchBar = (): void => {
  initFormatPicker(formatChanged, defaultTo, defaultConverter);
};

// ── File input change ──────────────────────────────────────────────────────────
fileInput.addEventListener("change", (e: Event) => {
  const files = (e.target as HTMLInputElement).files;
  if (!files) return;
  for (const file of Array.from(files)) {
    handleFile(file);
  }
});

// ── Page title ─────────────────────────────────────────────────────────────────
const setTitle = (): void => {
  const title = document.querySelector("h1");
  if (!title) return;
  title.textContent = `${ct("convert.title")} ${fileType ? `.${fileType}` : ""}`;
};

// ── Row deletion ───────────────────────────────────────────────────────────────
const resetIfNoFiles = (): void => {
  if (fileNames.length > 0) return;
  fileType = null;
  formatSelected = false;
  fileInput.removeAttribute("accept");
  convertButton.disabled = true;
  setTitle();
};

const deleteRow = (target: HTMLElement): void => {
  const filename = target.parentElement?.parentElement?.children?.[0]?.textContent ?? "";
  const row = target.parentElement?.parentElement;
  row?.remove();

  // remove from fileNames
  const index = fileNames.indexOf(filename);
  if (index !== -1) {
    fileNames.splice(index, 1);
  }

  // reset fileInput
  fileInput.value = "";

  resetIfNoFiles();

  postDelete({ filename }).catch(console.log);
};

// ── File upload via XHR ───────────────────────────────────────────────────────
const finishUpload = (): void => {
  pendingFiles -= 1;
  if (pendingFiles > 0) return;
  if (formatSelected && fileNames.length > 0) {
    convertButton.disabled = false;
  }
  convertButton.value = ct("convert.button");
};

// A file that never reached the server must not be submitted for conversion.
const failUpload = (file: File): void => {
  const row = (file as ExtendedFile).htmlRow;
  row?.remove();
  const index = fileNames.indexOf(file.name);
  if (index !== -1) {
    fileNames.splice(index, 1);
  }
  fileInput.value = "";
  finishUpload();
  resetIfNoFiles();
};

const uploadFile = (file: File): void => {
  convertButton.disabled = true;
  convertButton.value = ct("convert.uploading");
  pendingFiles += 1;

  const formData = new FormData();
  formData.append("file", file, file.name);

  const xhr = new XMLHttpRequest();
  xhr.open("POST", `${webroot}/upload`, true);

  xhr.onload = (): void => {
    if (xhr.status < 200 || xhr.status >= 300) {
      console.log(`Upload failed with status ${xhr.status}`);
      failUpload(file);
      return;
    }

    let data: { message?: string };
    try {
      data = JSON.parse(xhr.responseText) as { message?: string };
    } catch {
      console.warn("Failed to parse upload response:", xhr.responseText);
      failUpload(file);
      return;
    }

    finishUpload();

    // Remove the progress bar when upload is done
    const progressbar = (file as ExtendedFile).htmlRow?.getElementsByTagName("progress");
    progressbar?.[0]?.parentElement?.remove();
    console.log(data);
  };

  xhr.upload.onprogress = (e: ProgressEvent): void => {
    const sent = e.loaded;
    const total = e.total;
    if (total > 0) {
      console.log(`upload progress (${file.name}):`, (100 * sent) / total);
    }

    const progressbar = (file as ExtendedFile).htmlRow?.getElementsByTagName("progress");
    if (progressbar?.[0]) {
      progressbar[0].value = total > 0 ? (100 * sent) / total : 0;
    }
  };

  xhr.onerror = (): void => {
    console.log("Upload failed");
    failUpload(file);
  };

  xhr.send(formData);
};

// ── Form submission ────────────────────────────────────────────────────────────
formConvert.addEventListener("submit", () => {
  const hiddenInput = document.querySelector<HTMLInputElement>("input[name='file_names']")!;
  hiddenInput.value = JSON.stringify(fileNames);
  // ChameleonX: conversion settings (bitrate, quality, ...)
  const optionsInput = document.querySelector<HTMLInputElement>("input[name='options']");
  if (optionsInput) optionsInput.value = collectOptions();
});

// ── Init ───────────────────────────────────────────────────────────────────────
updateSearchBar();
