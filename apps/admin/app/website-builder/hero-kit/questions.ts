import type { Question } from "../../components/AskWindow";

/** Asked in every hero editor. */
export const olderVersionQuestion: Question = {
  title: "Load this older version?",
  text: "It replaces the changes you have not saved. Your store changes only when you publish.",
  yes: "Load it",
  danger: true
};

export const discardDraftQuestion = (hasPublished: boolean): Question => ({
  title: "Delete your draft?",
  text: hasPublished ? "You go back to the version shoppers see now. The draft is lost, and you cannot undo this." : "The draft is lost, and you cannot undo this.",
  yes: "Delete draft",
  danger: true
});

/** The design groups that "reset" puts back can be taken back with Undo. */
export const resetDesignQuestion = (whatChanges: string, whatStays: string): Question => ({
  title: "Reset the design?",
  text: `${whatChanges} back to how it started. ${whatStays} You can take this back with Undo.`,
  yes: "Reset"
});
