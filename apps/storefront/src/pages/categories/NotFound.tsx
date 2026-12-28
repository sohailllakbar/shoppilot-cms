import { t } from "@shoppilot/shared";
import { NotFoundView } from "../../components/NotFoundView";
import { useDocumentMeta } from "../../lib/useDocumentMeta";

export default function CategoryNotFound() {
  useDocumentMeta({ title: t("Category not found"), noindex: true });
  return <NotFoundView title={t("This category is not available")} text={t("The category may have been renamed, hidden, or removed.")} primary={{ label: t("View categories"), to: "/categories" }} secondary={{ label: t("Browse products"), to: "/products" }} />;
}
