import { Link } from "react-router-dom";
import { EmptyNote } from "./EmptyNote";

/** The one "not available" screen, shared by products, categories, collections and content pages. */
export function NotFoundView({ title, text, primary, secondary }: { title: string; text: string; primary: { label: string; to: string }; secondary: { label: string; to: string } }) {
  return (
    <EmptyNote level={1} icon="search" title={title} text={text}>
      <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Link to={primary.to} className="btn btn-primary">{primary.label}</Link>
        <Link to={secondary.to} className="btn btn-outline">{secondary.label}</Link>
      </div>
    </EmptyNote>
  );
}
