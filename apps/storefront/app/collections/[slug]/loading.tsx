import { StorefrontShell } from "../../components/StorefrontHeader";
import { CatalogSkeleton } from "../../components/catalog/CatalogPage";

export default function Loading() {
  return (
    <StorefrontShell label="Collection">
      <CatalogSkeleton label="Collection" title="Loading collection" />
    </StorefrontShell>
  );
}
