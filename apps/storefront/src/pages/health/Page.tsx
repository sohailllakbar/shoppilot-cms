import { t } from "@shoppilot/shared";
/** For uptime checks: it answers without asking the API, so it says that this server draws pages. */
export default function HealthPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
      <h1 className="heading text-3xl sm:text-4xl">{t("The store is running")}</h1>
      <p className="mt-3 leading-7 text-slate-600">{t("Pages open as they should.")}</p>
    </main>
  );
}
