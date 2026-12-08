import { Loader2, Lock } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { useAuthStore } from "@/store/useAuthStore";
import type { MarketToggleItem } from "@/types";

type MarketToggleProps = {
  items: MarketToggleItem[];
  selectedMarket: string;
  onSelect: (code: string) => void;
};

export function MarketToggle({
  items,
  selectedMarket,
  onSelect,
}: MarketToggleProps) {
  const openUpgradeModal = useAppStore((s) => s.openUpgradeModal);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const navigate = useNavigate();
  const location = useLocation();

  const sorted = [...items].sort((a, b) => {
    if (a.code === selectedMarket) return -1;
    if (b.code === selectedMarket) return 1;
    if (a.accessible && !b.accessible) return -1;
    if (!a.accessible && b.accessible) return 1;
    return 0;
  });

  return (
    <div className="flex items-center gap-1 rounded-lg border border-surface-border bg-surface-card p-1">
      {sorted.map((item) => {
        const isSelected = item.code === selectedMarket;
        const isLoading = !!item.loading;
        const isLocked = !isLoading && !item.accessible;

        const handleClick = () => {
          if (isLocked && !isAuthenticated) {
            // A guest unlocks other markets by signing in, not by upgrading.
            navigate("/sign-in", { state: { from: location } });
          } else if (isLocked) {
            openUpgradeModal({
              market: item.label,
              marketCode: item.code,
              reason: item.reason ?? undefined,
            });
          } else {
            onSelect(item.code);
          }
        };

        return (
          <button
            key={item.code}
            onClick={handleClick}
            disabled={isLoading}
            aria-busy={isLoading || undefined}
            className={cn(
              "flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors sm:px-3 sm:text-sm",
              isSelected && "bg-brand-primary text-white shadow-sm",
              isLoading && !isSelected && "cursor-wait text-text-secondary",
              !isSelected && !isLocked && !isLoading && "text-text-secondary hover:bg-surface-border/50 hover:text-text-primary",
              isLocked && "cursor-not-allowed select-none text-text-secondary/40",
            )}
          >
            {isLocked && <Lock className="h-3 w-3 shrink-0" />}
            {isLoading && !isSelected && <Loader2 className="h-3 w-3 shrink-0 animate-spin" aria-hidden />}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
