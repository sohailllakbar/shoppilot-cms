import { StorefrontShell } from "../../components/StorefrontHeader";
import { CatalogSkeleton } from "../../components/catalog/CatalogPage";

export default function Loading() {
  return (
    <StorefrontShell label="Category">
      <CatalogSkeleton label="Category" title="Loading category" />
    </StorefrontShell>
  );
}
