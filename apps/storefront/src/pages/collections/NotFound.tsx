import { NotFoundView } from "../../components/NotFoundView";
import { useDocumentMeta } from "../../lib/useDocumentMeta";

export default function CollectionNotFound() {
  useDocumentMeta({ title: "Collection not found", noindex: true });
  return <NotFoundView title="This collection is not available" text="The collection may have been moved, hidden, or removed." primary={{ label: "Browse products", to: "/products" }} secondary={{ label: "Back to home", to: "/" }} />;
}
