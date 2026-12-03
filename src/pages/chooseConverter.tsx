import Elysia, { t } from "elysia";

import { compatibleTargets, simpleTargets } from "../chameleonx/formats";
import { converterChoice } from "../chameleonx/settings";
import { SimpleTargetPicker, TargetPicker } from "../components/targetPicker";
import { getPossibleTargets, parseFileName } from "../converters/main";
import { normalizeFiletype } from "../helpers/normalizeFiletype";
import { i18n } from "../i18n/server";
import { userService } from "./user";

export const chooseConverter = new Elysia()
  .use(userService)
  .use(i18n)
  .post(
    "/conversions",
    ({ body, lang }) => {
      // prefer the file name so compound extensions like "nii.gz" resolve correctly,
      // but fall back to fileType when the name has no parseable extension
      const fileType =
        (body.fileName ? parseFileName(body.fileName).filetype : "") || body.fileType;
      const possibleTargets = getPossibleTargets(fileType);
      // ChameleonX: only compatible formats; the converter is picked automatically unless
      // CONVERTER_CHOICE=true lets people choose it
      const from = normalizeFiletype(fileType);
      return converterChoice() ? (
        <TargetPicker targets={compatibleTargets(from, possibleTargets)} lang={lang} />
      ) : (
        <SimpleTargetPicker groups={simpleTargets(from, possibleTargets)} lang={lang} />
      );
    },
    { body: t.Object({ fileType: t.String(), fileName: t.Optional(t.String()) }) },
  );
