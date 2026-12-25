// index.html shows this from the very first moment. It is read here before the app takes its place.
const firstLook = typeof document === "undefined" ? "" : (document.getElementById("root")?.innerHTML ?? "");

/** Shown only on a first visit or hard refresh, while the first page's code and data are on their way. */
export function FirstLoadSkeleton() {
  return <div dangerouslySetInnerHTML={{ __html: firstLook }} />;
}
