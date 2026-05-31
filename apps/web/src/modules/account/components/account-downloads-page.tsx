import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@ecommerce-platform/design-system/primitives/card";
import { Button } from "@ecommerce-platform/design-system/primitives/button";
import { Link } from "@tanstack/react-router";
import { Download } from "lucide-react";

import { API_BASE } from "@/modules/shared/api";
import { ErrorState, PageLoadingState } from "@/modules/shared/components/async-state";

import { useMyDownloadsQuery } from "../hooks";

export function AccountDownloadsPage() {
  const downloadsQuery = useMyDownloadsQuery();

  if (downloadsQuery.isPending) {
    return <PageLoadingState />;
  }

  if (downloadsQuery.isError) {
    return (
      <ErrorState
        title="Downloads unavailable"
        message="We could not load your downloads right now."
      />
    );
  }

  const downloads = downloadsQuery.data ?? [];

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-2xl font-medium">Downloads</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Digital purchases linked to your account.
        </p>
      </div>

      {downloads.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No downloads yet. Purchased digital products will appear here after checkout.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {downloads.map((download) => (
            <Card key={download.id}>
              <CardHeader className="gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-lg">{download.assetName}</CardTitle>
                  <CardDescription>
                    {download.productName} · Order{" "}
                    <Link
                      to="/account/orders/$orderId"
                      params={{ orderId: download.orderId }}
                      className="underline underline-offset-4"
                    >
                      {download.orderNumber}
                    </Link>
                  </CardDescription>
                </div>
                <Button asChild>
                  <a href={downloadUrl(download.accessToken)}>
                    <Download className="h-4 w-4" />
                    Download
                  </a>
                </Button>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {download.maxDownloads != null
                  ? `${download.downloadCount} of ${download.maxDownloads} downloads used`
                  : `${download.downloadCount} downloads`}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function downloadUrl(accessToken: string) {
  return new URL(`/v1/downloads/${accessToken}`, API_BASE).toString();
}
