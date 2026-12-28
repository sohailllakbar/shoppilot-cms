import type { FactKind, ProductFact } from "@shoppilot/shared";

export const questionsPath = "/api/product-attributes/definitions?page=1&limit=100";

/** A question of the owner's own, as the store keeps it. */
export type OwnQuestion = { _id: string; name: string; slug: string; description: string; type: string; choices: Array<{ label: string; enabled: boolean }>; enabled: boolean };

export type OwnQuestions = { items: OwnQuestion[] };

export const kinds: Array<[kind: FactKind, name: string]> = [
  ["text", "A few words"],
  ["choice", "One from a list"],
  ["choices", "One or more from a list"],
  ["long", "A longer text"],
  ["yes", "Yes or no"]
];

export const savedType: Record<FactKind, string> = { text: "text", choice: "select", choices: "multiSelect", long: "textarea", yes: "boolean" };
const kindOf: Record<string, FactKind> = { textarea: "long", boolean: "yes", select: "choice", color: "choice", multiSelect: "choices" };

export const hasList = (kind: FactKind) => kind === "choice" || kind === "choices";

/** The question as the product form asks it. */
export const asFact = ({ slug, name, description, type, choices }: OwnQuestion): ProductFact => {
  const kind = kindOf[type] ?? "text";
  return { key: slug, label: name, kind, ...(hasList(kind) ? { suggestions: choices.filter(({ enabled }) => enabled).map(({ label }) => label) } : {}), ...(description ? { hint: description } : {}) };
};

/** The owner's questions stand below those of the kind of shop. The same one is not asked twice. */
export const withOwn = (facts: ProductFact[], questions: OwnQuestion[]) => [...facts, ...questions.filter(({ enabled, slug }) => enabled && !facts.some(({ key }) => key === slug)).map(asFact)];
