import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  useIcd11Cache,
  useKmhflCache,
  useRefreshAllCaches,
  useShaTariffCache,
} from "@/hooks/use-dataset-cache";
import { useT } from "@/hooks/use-t";
import { AlertCircle, CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type DatasetStatus = "fresh" | "stale" | "empty";

interface StatusRowProps {
  label: string;
  data: unknown[] | null | undefined;
  isStale: boolean;
  marker: string;
}

function getStatus(
  isStale: boolean,
  data: unknown[] | null | undefined,
): DatasetStatus {
  if (!data || data.length === 0) return "empty";
  return isStale ? "stale" : "fresh";
}

function StatusRow({ label, data, isStale, marker }: StatusRowProps) {
  const status = getStatus(isStale, data);
  const count = data && data.length > 0 ? data.length : 0;

  return (
    <div
      data-ocid={marker}
      className="flex items-center justify-between gap-3 rounded-md border border-border bg-background/40 px-3 py-2.5"
    >
      <div className="flex flex-col">
        <span className="text-sm font-medium text-card-foreground">
          {label}
        </span>
        <span className="text-xs text-muted-foreground">
          {count > 0 ? `${count} entries` : "No entries cached"}
        </span>
      </div>
      <div className="flex items-center gap-2">
        {status === "fresh" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Fresh
          </span>
        )}
        {status === "stale" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
            <AlertCircle className="h-3.5 w-3.5" />
            Stale
          </span>
        )}
        {status === "empty" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
            <AlertCircle className="h-3.5 w-3.5" />
            Empty
          </span>
        )}
      </div>
    </div>
  );
}

export default function CacheSettingsTab() {
  const t = useT();
  const icd11 = useIcd11Cache();
  const sha = useShaTariffCache();
  const kmhfl = useKmhflCache();
  const refreshAll = useRefreshAllCaches();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshAll();
      toast.success(t("admin.cacheRefreshed"));
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to refresh caches",
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  const refreshLabel = t("admin.refreshCache");

  return (
    <Card
      data-ocid="admin.cache.tab"
      className="bg-card border-border text-card-foreground"
    >
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-card-foreground">
          <RefreshCw className="h-4 w-4 text-primary" />
          {refreshLabel}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <StatusRow
          label="ICD-11 Codes"
          data={icd11.data}
          isStale={icd11.isStale}
          marker="admin.cache.status.icd11"
        />
        <StatusRow
          label="SHA Tariffs"
          data={sha.data}
          isStale={sha.isStale}
          marker="admin.cache.status.sha"
        />
        <StatusRow
          label="KMHFL Facilities"
          data={kmhfl.data}
          isStale={kmhfl.isStale}
          marker="admin.cache.status.kmhfl"
        />
        <div className="pt-2">
          <Button
            data-ocid="admin.cache.refresh_button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="w-full sm:w-auto"
          >
            {isRefreshing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Refreshing...
              </>
            ) : (
              <>
                <RefreshCw className="mr-2 h-4 w-4" />
                {refreshLabel}
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
