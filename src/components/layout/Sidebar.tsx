import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, ClipboardList, ExternalLink, Loader2, Lock, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { getIcon } from "@/lib/icons";
import { PlanBadge } from "@/components/PlanBadge";
import { BrandLogo } from "@/components/BrandLogo";
import { useAppStore } from "@/store/useAppStore";
import { useAuthStore } from "@/store/useAuthStore";
import { Button } from "@/components/ui/button";
import type { SidebarItem } from "@/types";

/** Survey link from VITE_SURVEY_LINK; only http(s) URLs, anything else hides the button. */
const SURVEY_URL = (() => {
  const url = import.meta.env.VITE_SURVEY_LINK?.trim();
  return url && /^https?:\/\//i.test(url) ? url : null;
})();

type SidebarProps = {
  items: SidebarItem[];
};

export function Sidebar({ items }: SidebarProps) {
  const { t } = useTranslation();
  const {
    sidebarCollapsed,
    setSidebarCollapsed,
    sidebarOpen,
    setSidebarOpen,
    openUpgradeModal,
  } = useAppStore();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const navigate = useNavigate();
  const location = useLocation();
  const visibleItems = items.filter((i) => i.visible);
  const showLabels = !sidebarCollapsed || sidebarOpen; // Always full on mobile drawer

  return (
    <>
      {/* Mobile overlay */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/40 transition-opacity lg:hidden",
          sidebarOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={() => setSidebarOpen(false)}
        aria-hidden
      />
      <aside
        className={cn(
          "flex flex-col border-r border-surface-border bg-surface-card transition-all duration-200",
          "fixed inset-y-0 left-0 z-50 w-64 lg:relative lg:inset-auto",
          sidebarCollapsed ? "lg:w-[72px]" : "lg:w-64",
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-surface-border px-4">
          <div
            className={cn(
              "flex items-center gap-2",
              !showLabels && "justify-center w-full",
            )}
          >
            <BrandLogo className="h-9 w-9" />
            {showLabels && (
              <span className="font-semibold tracking-tight text-brand-primary dark:text-text-primary">ALumiEye</span>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label={t("common.closeMenu")}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>
        <nav className="flex-1 space-y-0.5 p-2">
          {visibleItems.map((item) => {
            const Icon = getIcon(item.icon);
            const isLoading = !!item.loading;
            const isLocked = !isLoading && !item.accessible;

            const content = (
              <>
                {isLoading && !showLabels ? (
                  <Loader2 className="h-5 w-5 shrink-0 animate-spin text-text-secondary" aria-hidden />
                ) : (
                  <Icon
                    className={cn("h-5 w-5 shrink-0", (isLocked || isLoading) && "opacity-60")}
                  />
                )}
                {showLabels && (
                  <>
                    <span className="truncate">{item.label}</span>
                    {item.badge && (
                      <PlanBadge
                        label={t(
                          `nav.badges.${item.badge === "Pro" ? "pro" : "premium"}`,
                          { defaultValue: item.badge },
                        )}
                        variant={item.badge === "Pro" ? "pro" : "premium"}
                        className="ml-auto"
                      />
                    )}
                    {isLocked && (
                      <Lock className="ml-auto h-4 w-4 text-text-secondary" />
                    )}
                    {isLoading && (
                      <Loader2
                        className={cn("h-4 w-4 shrink-0 animate-spin text-text-secondary", !item.badge && "ml-auto")}
                        aria-hidden
                      />
                    )}
                  </>
                )}
              </>
            );

            // Access not known yet: not clickable, so a guess never opens the
            // upgrade modal or sign-in by mistake.
            if (isLoading) {
              return (
                <div
                  key={item.key}
                  aria-busy="true"
                  aria-disabled="true"
                  title={showLabels ? undefined : item.label}
                  className={cn(
                    "flex w-full cursor-wait items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-text-secondary",
                    !showLabels && "justify-center px-0",
                  )}
                >
                  {content}
                  {!showLabels && <span className="sr-only">{item.label}</span>}
                </div>
              );
            }

            if (isLocked) {
              return (
                <button
                  key={item.key}
                  onClick={() => {
                    if (isAuthenticated) {
                      openUpgradeModal({
                        feature: item.label,
                        reasonKey: "upgradeToProFeature",
                      });
                    } else {
                      navigate("/sign-in", { state: { from: location } });
                    }
                    setSidebarOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors",
                    "text-text-secondary hover:bg-surface-border/50 hover:text-text-primary",
                    !showLabels && "justify-center px-0",
                  )}
                >
                  {content}
                </button>
              );
            }

            return (
              <NavLink
                key={item.key}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-brand-primary/10 text-brand-primary dark:text-brand-light"
                      : "text-text-secondary hover:bg-surface-border/50 hover:text-text-primary",
                    !showLabels && "justify-center px-0",
                  )
                }
              >
                {content}
              </NavLink>
            );
          })}
        </nav>
        {SURVEY_URL && (
          <div className="border-t border-surface-border p-2">
            <a
              href={SURVEY_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setSidebarOpen(false)}
              title={showLabels ? undefined : t("nav.survey")}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-text-secondary transition-colors",
                "hover:bg-surface-border/50 hover:text-text-primary",
                !showLabels && "justify-center px-0",
              )}
            >
              <ClipboardList className="h-5 w-5 shrink-0" aria-hidden />
              {showLabels ? (
                <>
                  <span className="truncate">{t("nav.survey")}</span>
                  <ExternalLink className="ml-auto h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden />
                </>
              ) : (
                <span className="sr-only">{t("nav.survey")}</span>
              )}
            </a>
          </div>
        )}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="hidden items-center justify-center border-t border-surface-border p-3 text-text-secondary hover:bg-surface-border/50 hover:text-text-primary lg:flex"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-5 w-5" />
          ) : (
            <ChevronLeft className="h-5 w-5" />
          )}
        </button>
      </aside>
    </>
  );
}
