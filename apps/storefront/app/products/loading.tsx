import { StorefrontShell } from "../components/StorefrontHeader";
import { CatalogSkeleton } from "../components/catalog/CatalogPage";

export default function Loading() {
  return (
    <StorefrontShell label="Products">
      <CatalogSkeleton label="Catalog" title="Loading products" />
    </StorefrontShell>
  );
}
