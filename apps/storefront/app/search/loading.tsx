import { StorefrontShell } from "../components/StorefrontHeader";
import { CatalogSkeleton } from "../components/catalog/CatalogPage";

export default function Loading() {
  return (
    <StorefrontShell label="Search">
      <CatalogSkeleton label="Search" title="Loading search results" />
    </StorefrontShell>
  );
}
