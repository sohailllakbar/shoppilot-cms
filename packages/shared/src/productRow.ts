type RowSection = { layout?: string; settings?: { rowLayout?: string; cardDensity?: string; animateCards?: unknown; showCardText?: unknown; showDescription?: unknown } | Record<string, unknown> };

/**
 * How a row of products is laid out, and whether the cards show their short text.
 *
 * Rows saved before 28 December 2026 have no "showCardText". The store drew most of those as a row to
 * swipe, whatever they said, and one switch stood for the text under the title and for the text on the
 * cards. They keep their look until the owner saves them again.
 */
export const readProductRow = ({ layout, settings = {} }: RowSection): { layout: "carousel" | "grid"; showCardText: boolean } => {
  const { rowLayout, cardDensity, animateCards, showCardText, showDescription } = settings;
  const isOld = showCardText === undefined;
  const alwaysSwiped = isOld && (cardDensity ?? "editorial") === "editorial" && animateCards !== false;
  return {
    layout: alwaysSwiped || (rowLayout ?? layout) === "carousel" ? "carousel" : "grid",
    showCardText: (isOld ? showDescription : showCardText) === true
  };
};
