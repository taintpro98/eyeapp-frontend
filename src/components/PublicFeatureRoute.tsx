import { Navigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchAllMarkets } from "@/api/markets";
import { useMarket } from "@/hooks/useMarket";
import { useAuthStore } from "@/store/useAuthStore";

type Props = {
  /** Feature code the page needs, e.g. "dashboard". */
  feature: string;
  children: React.ReactNode;
};

/**
 * Lets guests open a page when the market's public plan includes its feature;
 * other guests go to sign-in. Signed-in users always pass (the sidebar and the
 * API enforce their own plan).
 */
export function PublicFeatureRoute({ feature, children }: Props) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const location = useLocation();
  const market = useMarket();
  const { data: markets, isSuccess } = useQuery({
    queryKey: ["markets"],
    queryFn: fetchAllMarkets,
    enabled: !isAuthenticated,
  });

  if (isAuthenticated) return <>{children}</>;
  if (!isSuccess) return null;
  const current = markets.find((m) => m.code === market);
  // Unknown market code: AppShell redirects to a market the guest can browse.
  if (!current) return null;
  if (!current.public_features.includes(feature)) {
    return <Navigate to="/sign-in" state={{ from: location }} replace />;
  }
  return <>{children}</>;
}
