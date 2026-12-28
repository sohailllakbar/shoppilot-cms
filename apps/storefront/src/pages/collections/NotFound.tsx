import { t } from "@shoppilot/shared";
import { NotFoundView } from "../../components/NotFoundView";
import { useDocumentMeta } from "../../lib/useDocumentMeta";

export default function CollectionNotFound() {
  useDocumentMeta({ title: t("Collection not found"), noindex: true });
  return <NotFoundView title={t("This collection is not available")} text={t("The collection may have been moved, hidden, or removed.")} primary={{ label: t("Browse products"), to: "/products" }} secondary={{ label: t("Back to home"), to: "/" }} />;
}
