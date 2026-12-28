import { t } from "@shoppilot/shared";
import { NotFoundView } from "../../components/NotFoundView";
import { useDocumentMeta } from "../../lib/useDocumentMeta";

export default function CmsPageNotFound() {
  useDocumentMeta({ title: t("Page not found"), noindex: true });
  return <NotFoundView title={t("This page is not available")} text={t("The page may have been moved, hidden, or removed.")} primary={{ label: t("Back to home"), to: "/" }} secondary={{ label: t("Browse products"), to: "/products" }} />;
}
