import { ContentBlocksRenderer } from "@ecommerce-platform/design-system/components/content-blocks-renderer";

import { isNotFoundError } from "@/modules/shared/api";
import { ErrorState, PageLoadingState } from "@/modules/shared/components/async-state";

import { useHomeContent } from "../hooks";

export function HomePage() {
  const homeContent = useHomeContent();

  if (homeContent.isPending) {
    return <PageLoadingState />;
  }

  if (homeContent.isError && !isNotFoundError(homeContent.error)) {
    return (
      <ErrorState
        title="Home page unavailable"
        message="We could not load the storefront content right now."
      />
    );
  }

  const blocks = homeContent.data?.data.blocks ?? [];

  return (
    <main>
      {blocks.length > 0 ? (
        <ContentBlocksRenderer blocks={blocks} />
      ) : null}
    </main>
  );
}
