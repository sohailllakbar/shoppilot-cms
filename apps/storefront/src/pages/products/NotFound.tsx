import { NotFoundView } from "../../components/NotFoundView";
import { useDocumentMeta } from "../../lib/useDocumentMeta";

export default function ProductNotFound() {
  useDocumentMeta({ title: "Product not found", noindex: true });
  return <NotFoundView title="This product is not available" text="It may have sold out or been removed. There is plenty more to browse." primary={{ label: "Browse products", to: "/products" }} secondary={{ label: "View categories", to: "/categories" }} />;
}
