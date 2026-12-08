import { useEffect } from "react";
import { Outlet, useNavigate, useParams, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { fetchBootstrap } from "@/api/bootstrap";
import { fetchAllMarkets, fetchUserMarkets } from "@/api/markets";
import { getSidebarNavItems, VN_STOCK_ONLY_NAV_KEYS } from "@/config/navigation";
import { VN_STOCK_MARKET_ID } from "@/api/fa";
import { useAppStore } from "@/store/useAppStore";
import { useAuthStore } from "@/store/useAuthStore";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { UpgradeModal } from "@/components/UpgradeModal";
import { LumiChatWidget } from "@/components/chat/LumiChatWidget";
import { cn } from "@/lib/utils";

/**
 * The sidebar shows spinners until these access queries succeed, so they keep
 * retrying while the backend is unreachable (1s, 2s, 4s… then every 10s) and the
 * locks appear by themselves once it answers. A 4xx is a real answer: no retry.
 */
const ACCESS_RETRY = {
  retry: (_count: number, err: Error) => {
    const status = (err as Error & { status?: number }).status;
    return !(status !== undefined && status >= 400 && status < 500);
  },
  retryDelay: (attempt: number) => Math.min(1000 * 2 ** attempt, 10_000),
};

export function AppShell() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { market: urlMarket } = useParams<{ market?: string }>();

  const { data: bootstrap, isLoading: bootstrapLoading } = useQuery({
    queryKey: ["bootstrap"],
    queryFn: fetchBootstrap,
  });
  const { data: allMarkets = [], isSuccess: allMarketsLoaded } = useQuery({
    queryKey: ["markets"],
    queryFn: fetchAllMarkets,
    ...ACCESS_RETRY,
  });
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { data: userMarkets = [], isSuccess: marketsLoaded } = useQuery({
    queryKey: ["me/markets"],
    queryFn: fetchUserMarkets,
    enabled: isAuthenticated,
    ...ACCESS_RETRY,
  });

  const { selectedMarket, setSelectedMarket, lumiDocked } = useAppStore();
  const authUser = useAuthStore((s) => s.user);

  // Markets the visitor can browse: their subscriptions, or for a guest every
  // market whose public plan opens at least one page.
  const browsableKey = (
    isAuthenticated
      ? userMarkets.map((m) => m.code)
      : allMarkets.filter((m) => m.public_features?.length).map((m) => m.code)
  ).join(",");

  // Redirect to onboarding if user has no markets yet.
  useEffect(() => {
    if (isAuthenticated && marketsLoaded && userMarkets.length === 0) {
      navigate("/onboarding", { replace: true });
    }
  }, [isAuthenticated, marketsLoaded, userMarkets, navigate]);

  // Keep the Zustand store in sync with the URL market param.
  // When on market-agnostic pages (profile, billing) the param is absent —
  // in that case we leave the store as-is so it retains the last known market.
  useEffect(() => {
    if (!urlMarket) return;
    const browsable = browsableKey ? browsableKey.split(",") : [];
    if (browsable.includes(urlMarket)) {
      if (urlMarket !== selectedMarket) setSelectedMarket(urlMarket);
    } else if (browsable.length > 0) {
      // URL has an invalid/inaccessible market → redirect to the first valid one
      const fallback = browsable[0];
      const pageParts = location.pathname.split("/").slice(3).join("/");
      navigate(`/app/${fallback}/${pageParts || "dashboard"}`, { replace: true });
    }
  }, [urlMarket, browsableKey, selectedMarket, setSelectedMarket, navigate, location.pathname]);

  if (bootstrapLoading || !bootstrap) {
    return (
      <div className="flex h-screen items-center justify-center bg-surface-bg">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-primary border-t-transparent" />
          <p className="text-sm text-text-secondary">{t("appShell.loading")}</p>
        </div>
      </div>
    );
  }

  // Map sidebar nav keys to feature codes in the subscription system
  const SIDEBAR_FEATURE_MAP: Record<string, string> = {
    dashboard:     "dashboard",
    market:        "market",
    signals:       "signals",
    positions:     "positions_open",
    "closed-positions": "positions_closed",
    watchlist:     "watchlist",
    portfolio:     "portfolio",
    analysis:      "analysis",
    "ai-insights": "ai_insights",
  };

  // Until the market catalog (and, signed in, the user's plans) has come back we do
  // not know what is locked: items show a spinner instead of a wrong lock. A failed
  // request keeps the spinner too; locks appear only from a real answer.
  const accessLoading = !allMarketsLoaded || (isAuthenticated && !marketsLoaded);

  const currentMarket = userMarkets.find((m) => m.code === selectedMarket);
  // Signed in: features of the user's plan (the API adds the public ones).
  // Guest: only the market's public features, and pages without a feature stay locked.
  const accessibleFeatures = new Set(
    isAuthenticated
      ? (currentMarket?.features ?? []).filter((f) => f.accessible).map((f) => f.code)
      : (allMarkets.find((m) => m.code === selectedMarket)?.public_features ?? []),
  );

  const { sidebar } = bootstrap.navigation;
  const isVnStock =
    (allMarkets.find((m) => m.code === selectedMarket)?.market_id ?? (selectedMarket === "crypto" ? 1 : VN_STOCK_MARKET_ID)) ===
    VN_STOCK_MARKET_ID;
  const sidebarNavItems = getSidebarNavItems(sidebar)
    .filter((item) => isVnStock || !(VN_STOCK_ONLY_NAV_KEYS as readonly string[]).includes(item.key))
    .map((item) => {
      const featureCode = SIDEBAR_FEATURE_MAP[item.key];
      const accessible = featureCode
        ? accessibleFeatures.has(featureCode)
        : isAuthenticated && item.accessible;

      // Inject the current market into paths that start with /app/.
      // e.g. "/app/positions" → "/app/stocks/positions"
      // Market-agnostic paths (profile, billing, settings) don't go through
      // this sidebar so they keep their /app/<page> form unchanged.
      const path = item.path.replace(/^\/app\//, `/app/${selectedMarket}/`);

      return {
        ...item,
        path,
        label: t(`nav.${item.key}`),
        accessible: accessLoading ? false : accessible,
        loading: accessLoading,
      };
    });

  const accessibleCodes = new Set(browsableKey.split(","));
  const marketItems = allMarkets.map((m) => ({
    code: m.code,
    label: t(`marketToggle.${m.code}`, { defaultValue: m.name }),
    accessible: accessLoading ? false : accessibleCodes.has(m.code),
    loading: accessLoading,
    selected: m.code === selectedMarket,
    reason: null,
  }));

  // Switching markets: navigate to the same page under the new market.
  const handleMarketSelect = (code: string) => {
    if (code === selectedMarket) return;
    // Extract page path after /app/<market>/ (or fall back to "dashboard")
    const parts = location.pathname.split("/");
    // parts: ["", "app", "<market>", "<page>", ...]
    const pageParts = parts.slice(3).join("/");
    navigate(`/app/${code}/${pageParts || "dashboard"}`, { replace: false });
  };

  // Lumi chat needs a signed-in user with ai_insights; guests do not get the button.
  const showLumi = isAuthenticated && !lumiDocked;

  return (
    <div className="flex h-screen bg-surface-bg">
      <Sidebar items={sidebarNavItems} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar
          marketToggleItems={marketItems}
          selectedMarket={selectedMarket}
          onMarketSelect={handleMarketSelect}
          userDisplayName={authUser?.display_name ?? bootstrap.user.displayName}
          planCode={currentMarket?.plan ?? "free"}
          isGuest={!isAuthenticated}
        />
        {/* While the floating Lumi button shows, keep the end of every page clear of it:
            button + "Hỏi Lumi" hint + offset stack ~136px tall (sm), so reserve 9rem. */}
        <main className={cn("flex-1 overflow-auto p-4 sm:p-6", showLumi && "pb-36 sm:pb-36")}>
          <Outlet />
        </main>
      </div>
      <UpgradeModal />
      {showLumi && <LumiChatWidget />}
    </div>
  );
}
