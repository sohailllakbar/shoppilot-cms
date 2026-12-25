import { NotFoundView } from "../../components/NotFoundView";
import { useDocumentMeta } from "../../lib/useDocumentMeta";

export default function CategoryNotFound() {
  useDocumentMeta({ title: "Category not found", noindex: true });
  return <NotFoundView title="This category is not available" text="The category may have been renamed, hidden, or removed." primary={{ label: "View categories", to: "/categories" }} secondary={{ label: "Browse products", to: "/products" }} />;
}
