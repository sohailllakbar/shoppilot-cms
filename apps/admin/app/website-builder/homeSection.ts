/** The section named in the address (?id=…), else the first one. ?id=new starts a new one. */
export const sectionToOpen = <Section extends { _id: string }>(sections: Section[] = []): Section | null => {
  const id = new URLSearchParams(window.location.search).get("id");
  if (id === "new") return null;
  return sections.find((section) => section._id === id) ?? sections[0] ?? null;
};

/** After the first save a new section has an address of its own, so a reload opens it again. */
export const rememberSection = (id: string | undefined) => {
  if (id) window.history.replaceState(null, "", `${window.location.pathname}?id=${id}`);
};

/** The Home page screen decides the order, so saving a section that exists leaves its place alone. */
export const keepPlace = <Body extends { sortOrder: number }>({ sortOrder, ...rest }: Body, isNew: boolean) => (isNew ? { ...rest, sortOrder } : rest);
