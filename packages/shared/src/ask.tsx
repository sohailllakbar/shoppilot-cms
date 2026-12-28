import { t } from "./words";
import { useCallback, useEffect, useRef, useState } from "react";

export type Question = {
  title: string;
  /** What happens, and whether it can be undone. */
  text: string;
  /** The word on the button that goes ahead, such as "Delete". */
  yes: string;
  no?: string;
  /** Something is lost for good: the button is red, and Enter does not press it. */
  danger?: boolean;
};

let show: ((question: Question, answer: (yes: boolean) => void) => void) | null = null;

/** Asks before something happens: `if (!(await ask({ ... }))) return;` */
export const ask = (question: Question) => new Promise<boolean>((answer) => (show ? show(question, answer) : answer(false)));

export type AskWindowProps = {
  /** The address of the page. A question goes away together with the page that asked it. */
  page: string;
  classes: Record<"window" | "content" | "title" | "text" | "buttons" | "no" | "yes" | "danger", string>;
};

/** The window behind `ask`. It stands once in an app, outside its pages. */
export function AskWindow({ page, classes }: AskWindowProps) {
  const windowRef = useRef<HTMLDialogElement>(null);
  const yesRef = useRef<HTMLButtonElement>(null);
  const answerRef = useRef<((yes: boolean) => void) | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);

  const finish = useCallback((yes: boolean) => {
    const answer = answerRef.current;
    answerRef.current = null;
    windowRef.current?.close();
    answer?.(yes);
  }, []);

  useEffect(() => {
    show = (next, answer) => {
      finish(false);
      answerRef.current = answer;
      setQuestion({ ...next });
    };
    return () => {
      show = null;
      finish(false);
    };
  }, [finish]);

  useEffect(() => {
    if (!question || !answerRef.current) return;
    // The browser keeps the keyboard inside, closes on Escape and gives the focus back afterwards.
    windowRef.current?.showModal();
    if (!question.danger) yesRef.current?.focus();
  }, [question]);

  useEffect(() => () => finish(false), [page, finish]);

  return (
    <dialog
      ref={windowRef}
      role="alertdialog"
      aria-labelledby="ask-title"
      aria-describedby="ask-text"
      // Not onClose: the browser reports that a moment later, when the next question may already be open.
      onCancel={(event) => {
        event.preventDefault();
        finish(false);
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) finish(false);
      }}
      className={classes.window}
    >
      <div className={classes.content}>
        <h2 id="ask-title" className={classes.title}>{question?.title}</h2>
        <p id="ask-text" className={classes.text}>{question?.text}</p>
        <div className={classes.buttons}>
          <button type="button" onClick={() => finish(false)} className={classes.no}>{question?.no ?? t("Cancel")}</button>
          <button ref={yesRef} type="button" onClick={() => finish(true)} className={question?.danger ? classes.danger : classes.yes}>{question?.yes}</button>
        </div>
      </div>
    </dialog>
  );
}
