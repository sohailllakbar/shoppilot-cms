import { t } from "@shoppilot/shared";
import { NotFoundView } from "../../components/NotFoundView";
import { useDocumentMeta } from "../../lib/useDocumentMeta";

export default function ProductNotFound() {
  useDocumentMeta({ title: t("Product not found"), noindex: true });
  return <NotFoundView title={t("This product is not available")} text={t("It may have sold out or been removed. There is plenty more to browse.")} primary={{ label: t("Browse products"), to: "/products" }} secondary={{ label: t("View categories"), to: "/categories" }} />;
}
