import { StorefrontShell } from "../components/StorefrontHeader";
import { CategoryGridSkeleton } from "../components/catalog/CatalogPage";

export default function Loading() {
  return (
    <StorefrontShell label="Categories">
      <CategoryGridSkeleton />
    </StorefrontShell>
  );
}
