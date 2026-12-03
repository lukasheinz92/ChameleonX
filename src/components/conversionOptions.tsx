// "Conversion settings" panel on the convert page. Hidden until a target is picked; the browser
// (src/chameleonx/pickerClient.ts) shows the sections for the target's category and sends the
// chosen values as JSON in the hidden "options" field.

import {
  AUDIO_BITRATES,
  AUDIO_CHANNELS,
  AUDIO_SAMPLE_RATES,
  IMAGE_MAX_SIZES,
  IMAGE_QUALITIES,
  VIDEO_HEIGHTS,
  VIDEO_QUALITIES,
} from "../chameleonx/options";
import { type Lang, type MessageKey, translate } from "../i18n/messages";

const Field = ({
  label,
  name,
  only,
  lang,
  values,
}: {
  label: string;
  name: string;
  only?: string;
  lang: Lang;
  values: [string, string][];
}) => (
  <label class="flex flex-col gap-1.5 text-sm font-medium text-neutral-300" data-cx-only={only}>
    <span safe>{label}</span>
    <select data-cx-option={name} class="input py-2.5">
      <option value="" safe>
        {translate(lang, "options.auto")}
      </option>
      {values.map(([value, text]) => (
        <option value={value} safe>
          {text}
        </option>
      ))}
    </select>
  </label>
);

const Section = ({ kind, children }: { kind: string; children: JSX.Element[] }) => (
  <div
    class="
    hidden grid-cols-1 gap-4
    sm:grid-cols-3
  "
    data-cx-options={kind}
  >
    {children}
  </div>
);

export const ConversionOptionsPanel = ({ lang }: { lang: Lang }) => {
  const t = (key: MessageKey) => translate(lang, key);
  return (
    <div
      id="cx-options"
      class="mt-5 hidden rounded-xl border border-neutral-700/70 bg-neutral-900/50 p-4"
    >
      <div class="mb-3">
        <h3 class="text-sm font-semibold text-neutral-200" safe>
          {t("options.title")}
        </h3>
        <p class="text-xs text-neutral-500" safe>
          {t("options.hint")}
        </p>
      </div>
      <Section kind="audio">
        <Field
          lang={lang}
          name="audioBitrate"
          only="lossy-audio"
          label={t("options.audioBitrate")}
          values={AUDIO_BITRATES.map((v) => [String(v), `${v} kbps`])}
        />
        <Field
          lang={lang}
          name="audioSampleRate"
          label={t("options.sampleRate")}
          values={AUDIO_SAMPLE_RATES.map((v) => [String(v), `${(v / 1000).toFixed(1)} kHz`])}
        />
        <Field
          lang={lang}
          name="audioChannels"
          label={t("options.channels")}
          values={AUDIO_CHANNELS.map((v) => [
            String(v),
            v === 1 ? t("options.mono") : t("options.stereo"),
          ])}
        />
      </Section>
      <Section kind="video">
        <Field
          lang={lang}
          name="videoHeight"
          label={t("options.videoHeight")}
          values={VIDEO_HEIGHTS.map((v) => [String(v), v === 2160 ? "2160p (4K)" : `${v}p`])}
        />
        <Field
          lang={lang}
          name="videoQuality"
          only="crf-video"
          label={t("options.videoQuality")}
          values={VIDEO_QUALITIES.map((v) => [v, t(`options.quality.${v}` as MessageKey)])}
        />
        <Field
          lang={lang}
          name="audioBitrate"
          only="crf-video"
          label={t("options.audioBitrate")}
          values={AUDIO_BITRATES.map((v) => [String(v), `${v} kbps`])}
        />
      </Section>
      <Section kind="image">
        <Field
          lang={lang}
          name="imageQuality"
          only="lossy-image"
          label={t("options.imageQuality")}
          values={IMAGE_QUALITIES.map((v) => [String(v), `${v} %`])}
        />
        <Field
          lang={lang}
          name="imageMaxSize"
          label={t("options.imageMaxSize")}
          values={IMAGE_MAX_SIZES.map((v) => [String(v), `${v} px`])}
        />
      </Section>
    </div>
  );
};
