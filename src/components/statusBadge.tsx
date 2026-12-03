import { type Lang, statusTone, translateStatus } from "../i18n/messages";

const toneClasses = {
  success: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  error: "bg-red-500/15 text-red-700 dark:text-red-300",
  neutral: "bg-neutral-700/60 text-neutral-300",
};

export const StatusBadge = ({ status, lang }: { status: string; lang: Lang }) => {
  const tone = statusTone(status);
  return (
    <span
      class={`
        badge
        ${toneClasses[tone]}
      `}
    >
      {tone === "pending" ? (
        <span class="size-1.5 animate-pulse rounded-full bg-current" aria-hidden="true" />
      ) : null}
      <span safe>{translateStatus(lang, status)}</span>
    </span>
  );
};
