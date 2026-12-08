import { useTranslation } from "react-i18next";
import { Facebook, RefreshCw, Wrench } from "lucide-react";
import { Lumi } from "@/components/Lumi";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Button } from "@/components/ui/button";

/** HTTP status the backend answers while it is under maintenance (Service Unavailable). */
const MAINTENANCE_CODE = 503;

/** ALumiEye Facebook page (same link as the landing footer and the blog). */
const CONTACT_URL = "https://www.facebook.com/profile.php?id=61567715214647";

/** Where "Try again" goes: the page the user was on, if it is a path inside this app. */
function returnPath(): string {
  const from = new URLSearchParams(window.location.search).get("from");
  // Same-origin paths only ("/app/..."): never "//host", "/\host" (browsers read it
  // as "//host") or a full URL.
  return from && from.startsWith("/") && !/^\/[/\\]/.test(from) ? from : "/";
}

/** Shown while the system is under maintenance. Standalone: needs no API or sign-in. */
export function MaintenancePage() {
  const { t } = useTranslation();

  return (
    <div className="relative flex min-h-screen flex-col bg-surface-bg">
      <header className="flex items-center justify-between px-4 py-4 sm:px-6">
        <div className="flex items-center gap-2">
          <BrandLogo className="h-9 w-9" />
          <span className="font-semibold tracking-tight text-brand-primary dark:text-text-primary">ALumiEye</span>
        </div>
        <div className="flex items-center gap-1">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-sm text-center">
          <div className="relative mx-auto h-28 w-28 motion-safe:animate-[float_4s_ease-in-out_infinite] sm:h-32 sm:w-32">
            <Lumi mood="thinking" className="h-full w-full" />
            <span className="absolute -bottom-1 -right-1 flex h-10 w-10 items-center justify-center rounded-full bg-brand-primary text-white shadow-card ring-4 ring-surface-bg sm:h-11 sm:w-11">
              <Wrench className="h-5 w-5" aria-hidden />
            </span>
          </div>

          {/* Big status code, like GitHub's error pages; screen readers hear "Error code: 503". */}
          <p
            className="mt-6 text-8xl font-extrabold leading-none tracking-tighter text-brand-primary tabular-nums dark:text-brand-light sm:text-9xl"
            aria-label={t("maintenance.code", { code: MAINTENANCE_CODE })}
          >
            {MAINTENANCE_CODE}
          </p>

          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
            {t("maintenance.title")}
          </h1>
          <p className="mt-2 text-text-secondary">{t("maintenance.description")}</p>

          <Button className="mt-8" onClick={() => window.location.assign(returnPath())}>
            <RefreshCw className="mr-2 h-4 w-4" aria-hidden />
            {t("maintenance.retry")}
          </Button>
          <p className="mt-4 flex items-center justify-center gap-1.5 text-sm text-text-secondary">
            {t("maintenance.contactPrompt")}
            <a
              href={CONTACT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-brand-primary underline-offset-4 hover:underline dark:text-brand-light"
            >
              <Facebook className="h-4 w-4" aria-hidden />
              {t("maintenance.contact")}
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
