import { NotFoundView } from "../../components/NotFoundView";
import { useDocumentMeta } from "../../lib/useDocumentMeta";

export default function CmsPageNotFound() {
  useDocumentMeta({ title: "Page not found", noindex: true });
  return <NotFoundView title="This page is not available" text="The page may have been moved, hidden, or removed." primary={{ label: "Back to home", to: "/" }} secondary={{ label: "Browse products", to: "/products" }} />;
}
