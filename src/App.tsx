import { lazy, Suspense } from "react";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthInit } from "@/components/AuthInit";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PublicFeatureRoute } from "@/components/PublicFeatureRoute";
import { AuthGuard } from "@/components/AuthGuard";
import { SignInPage } from "@/pages/SignIn";
import { SignUpPage } from "@/pages/SignUp";
import { VerifyEmailPage } from "@/pages/VerifyEmail";
import { DashboardPage } from "@/pages/Dashboard";
import { SignalsPage } from "@/pages/Signals";
import { WatchlistPage } from "@/pages/Watchlist";
import { PortfolioPage } from "@/pages/Portfolio";
import { AIInsightsPage } from "@/pages/AIInsights";
import { AssetAnalysisPage } from "@/pages/AssetAnalysis";
import { BillingPage } from "@/pages/Billing";
import { ProfilePage } from "@/pages/Profile";
import { SettingsPage } from "@/pages/Settings";
import { PositionsPage } from "@/pages/Positions";
import { PositionDetailPage } from "@/pages/PositionDetail";
import { OnboardingPage } from "@/pages/Onboarding";
import { MaintenancePage } from "@/pages/Maintenance";

// Pages that pull in recharts (fundamental analysis, market overview) load on demand.
const FundamentalPage = lazy(() => import("@/pages/Fundamental").then((m) => ({ default: m.FundamentalPage })));
const MarketPage = lazy(() => import("@/pages/Market").then((m) => ({ default: m.MarketPage })));
const FundamentalTickerPage = lazy(() =>
  import("@/pages/FundamentalTicker").then((m) => ({ default: m.FundamentalTickerPage })),
);

function PageFallback() {
  return (
    <div className="flex justify-center py-24">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-primary border-t-transparent" />
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthInit />
      <Routes>
        {/* Redirect root to a default market. AppShell will redirect to the
            user's first accessible market if "stocks" is not in their plan. */}
        <Route path="/" element={<Navigate to="/app/stocks/dashboard" replace />} />

        {/* Public auth pages */}
        <Route
          path="/sign-in"
          element={
            <AuthGuard>
              <SignInPage />
            </AuthGuard>
          }
        />
        <Route
          path="/sign-up"
          element={
            <AuthGuard>
              <SignUpPage />
            </AuthGuard>
          }
        />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/maintenance" element={<MaintenancePage />} />

        {/* Onboarding (protected, no AppShell) */}
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute>
              <OnboardingPage />
            </ProtectedRoute>
          }
        />

        {/* App shell: open to guests, who see only the pages of the public plan */}
        <Route path="/app" element={<AppShell />}>
          {/* Market-scoped pages a guest may open when the market's public plan has them */}
          <Route path=":market">
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route
              path="dashboard"
              element={
                <PublicFeatureRoute feature="dashboard">
                  <DashboardPage />
                </PublicFeatureRoute>
              }
            />
            <Route
              path="market"
              element={
                <PublicFeatureRoute feature="market">
                  <Suspense fallback={<PageFallback />}>
                    <MarketPage />
                  </Suspense>
                </PublicFeatureRoute>
              }
            />
          </Route>

          {/* Everything else needs sign-in */}
          <Route
            element={
              <ProtectedRoute>
                <Outlet />
              </ProtectedRoute>
            }
          >
            {/* Market-agnostic account pages — static segments take priority over :market */}
            <Route path="profile" element={<ProfilePage />} />
            <Route path="billing" element={<BillingPage />} />
            <Route path="settings" element={<SettingsPage />} />

            <Route path=":market">
              <Route path="signals" element={<SignalsPage />} />
              <Route path="positions" element={<PositionsPage key="open" view="open" />} />
              <Route path="closed-positions" element={<PositionsPage key="closed" view="closed" />} />
              <Route path="positions/:positionId" element={<PositionDetailPage />} />
              <Route path="watchlist" element={<WatchlistPage />} />
              <Route path="portfolio" element={<PortfolioPage />} />
              <Route path="analysis" element={<AssetAnalysisPage />} />
              <Route path="analysis/:symbol" element={<AssetAnalysisPage />} />
              <Route path="ai-insights" element={<AIInsightsPage />} />
              <Route
                path="fundamental"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <FundamentalPage />
                  </Suspense>
                }
              />
              <Route
                path="fundamental/:ticker"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <FundamentalTickerPage />
                  </Suspense>
                }
              />
            </Route>
          </Route>

          {/* Fallback inside /app → redirect to default market */}
          <Route index element={<Navigate to="stocks/dashboard" replace />} />
        </Route>

        {/* Global 404 fallback */}
        <Route path="*" element={<Navigate to="/app/stocks/dashboard" replace />} />
      </Routes>
    </ThemeProvider>
  );
}

export default App;
