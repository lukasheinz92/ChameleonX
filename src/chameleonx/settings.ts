// ChameleonX settings that are not in upstream ConvertX.
// Read from the environment on every call, so tests (and a restart-free env change) can flip them.

type Env = Record<string, string | undefined>;

const flag = (value: string | undefined): boolean | undefined => {
  if (value === undefined || value.trim() === "") return undefined;
  return value.trim().toLowerCase() === "true";
};

/**
 * ACCOUNT_REQUIRED (default false): whether people must log in to convert files. Upstream's
 * ALLOW_UNAUTHENTICATED is still honoured when ACCOUNT_REQUIRED is not set.
 */
export function accountRequired(env: Env = process.env): boolean {
  const explicit = flag(env.ACCOUNT_REQUIRED);
  if (explicit !== undefined) return explicit;
  const allowUnauthenticated = flag(env.ALLOW_UNAUTHENTICATED);
  if (allowUnauthenticated !== undefined) return !allowUnauthenticated;
  return false;
}

/**
 * CONVERTER_CHOICE (default false): false shows each target format once and picks the recommended
 * converter automatically; true lets people choose the converter per format.
 */
export const converterChoice = (env: Env = process.env): boolean =>
  flag(env.CONVERTER_CHOICE) ?? false;
