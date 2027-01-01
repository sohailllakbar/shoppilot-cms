import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useAdminToast } from "../components/AdminToast";
import { CodeInput } from "../components/CodeInput";
import { FormSection } from "../components/formParts";
import { primaryButton } from "../components/listParts";
import { Input, RowButton } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { writeDate } from "../lib/local";
import { qrCode } from "../lib/qr";
import { SpareCodes } from "./SpareCodes";

export type SecondStepState = { isOn: boolean; since: string | null; spareCodesLeft: number };
type Setup = { secret: string; address: string };
type Step = { name: "rest" } | { name: "password" } | ({ name: "scan" } & Setup) | { name: "codes"; codes: string[] } | { name: "renew" | "off" };

const rest: Step = { name: "rest" };

/** A code from the phone after the password: switching it on, new spare codes, and switching it off. */
export function SecondStep({ state, email, reload }: { state: SecondStepState; email: string; reload: () => Promise<unknown> }) {
  const toast = useAdminToast();
  const [step, setStep] = useState<Step>(rest);
  const since = state.since ? writeDate(state.since, { day: "numeric", month: "long", year: "numeric" }) : "";
  const stop = () => setStep(rest);
  const post = async <Data,>(path: string, body: object) => (await apiFetch<Data>(`/api/auth/second-step/${path}`, { method: "POST", body: JSON.stringify(body) })).data as Data;

  const showCodes = async (request: Promise<{ spareCodes: string[] }>) => {
    const { spareCodes } = await request;
    setStep({ name: "codes", codes: spareCodes });
    await reload();
  };

  return (
    <FormSection title="Second step at sign-in" text="After your password we also ask for a code from your phone. Somebody who stole your password still cannot get in.">
      {step.name === "codes" ? (
        <SpareCodes codes={step.codes} email={email} onKept={stop} />
      ) : step.name === "scan" ? (
        <Scan {...step} onStop={stop} onCode={(code) => showCodes(post("confirm", { code }))} />
      ) : step.name === "password" ? (
        <Ask button="Go on" onStop={stop} onSend={async ({ password }) => setStep({ name: "scan", ...(await post<Setup>("start", { password })) })} />
      ) : step.name === "renew" ? (
        <Ask withCode button="Make new codes" onStop={stop} onSend={(answers) => showCodes(post("spare-codes", answers))}>Your old spare codes stop working.</Ask>
      ) : step.name === "off" ? (
        <Ask
          withCode
          button="Switch it off"
          onStop={stop}
          onSend={async (answers) => {
            await post("off", answers);
            stop();
            await reload();
            toast.success("The second step is off.");
          }}
        >
          Then your password alone is enough to sign in.
        </Ask>
      ) : state.isOn ? (
        <>
          <div className="text-sm leading-6">
            <p className="text-base font-semibold text-emerald-300">On since {since}</p>
            <p className={state.spareCodesLeft < 4 ? "text-amber-300" : "text-zinc-400"}>{state.spareCodesLeft === 0 ? "You have no spare codes left. Please make new ones now." : `${state.spareCodesLeft} spare ${state.spareCodesLeft === 1 ? "code" : "codes"} left${state.spareCodesLeft < 4 ? ". Please make new ones." : ""}`}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <RowButton onClick={() => setStep({ name: "renew" })}>New spare codes</RowButton>
            <RowButton danger onClick={() => setStep({ name: "off" })}>Switch it off</RowButton>
          </div>
        </>
      ) : (
        <button type="button" onClick={() => setStep({ name: "password" })} className={`${primaryButton} w-full sm:w-auto`}>Switch it on</button>
      )}
    </FormSection>
  );
}

function useSending() {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const send = async (problem: string, work: () => Promise<unknown>) => {
    setError(problem);
    if (problem) return;
    setIsBusy(true);
    try {
      await work();
    } catch (cause) {
      setError(getApiErrorMessage(cause, "This did not work. Please try again."));
    } finally {
      setIsBusy(false);
    }
  };
  return { isBusy, error, send };
}

const Answer = ({ error, button, isBusy, onStop }: { error: string; button: string; isBusy: boolean; onStop: () => void }) => (
  <>
    {error ? <p role="alert" className="text-sm font-semibold leading-6 text-red-300">{error}</p> : null}
    <div className="flex flex-wrap items-center gap-2">
      <button type="submit" disabled={isBusy} className={`${primaryButton} flex-1 disabled:opacity-60 sm:flex-none`}>{isBusy ? "One moment…" : button}</button>
      <RowButton disabled={isBusy} onClick={onStop}>Cancel</RowButton>
    </div>
  </>
);

/** The password, and the code when there is one: a computer that was left open must not be enough. */
function Ask({ withCode = false, button, children, onSend, onStop }: { withCode?: boolean; button: string; children?: ReactNode; onSend: (answers: { password: string; code: string }) => Promise<unknown>; onStop: () => void }) {
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [isSpare, setIsSpare] = useState(false);
  const { isBusy, error, send } = useSending();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = !password ? "Please type your password." : withCode && code.trim().length < 6 ? "Please type the whole code." : "";
    void send(problem, () => onSend({ password, code: code.trim() }));
  };
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {children ? <p className="text-sm leading-6 text-zinc-300">{children}</p> : null}
      <Input label="Your password" type="password" autoComplete="current-password" value={password} onChange={setPassword} />
      {withCode ? <CodeInput value={code} onChange={setCode} isSpare={isSpare} onSpare={(next) => { setIsSpare(next); setCode(""); }} /> : null}
      <Answer error={error} button={button} isBusy={isBusy} onStop={onStop} />
    </form>
  );
}

const Numbered = ({ number, title, children }: { number: number; title: string; children: ReactNode }) => (
  <li className="flex gap-4">
    <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-zinc-800 text-sm font-bold text-strong">{number}</span>
    <div className="min-w-0 flex-1 space-y-3 pt-1 text-sm leading-6 text-zinc-400">
      <h3 className="text-base font-semibold text-strong">{title}</h3>
      {children}
    </div>
  </li>
);

/** Somebody who works on the phone cannot point it at itself: there a button opens the code app. */
function Scan({ secret, address, onCode, onStop }: Setup & { onCode: (code: string) => Promise<unknown>; onStop: () => void }) {
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [isPhone, setIsPhone] = useState(false);
  const { isBusy, error, send } = useSending();
  const top = useRef<HTMLFormElement>(null);
  useEffect(() => {
    setIsPhone(window.matchMedia("(pointer: coarse)").matches);
    top.current?.scrollIntoView({ block: "nearest" });
  }, []);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(code.length < 6 ? "Please type the 6 numbers." : "", () => onCode(code));
  };

  const picture = <QrPicture text={address} />;
  return (
    <form ref={top} onSubmit={submit} noValidate className="space-y-6">
      <ol className="space-y-7">
        <Numbered number={1} title="Get a code app on your phone">
          <p>Google Authenticator and Microsoft Authenticator are free. On an iPhone, the app “Passwords” can do it too. Have one already? Go on.</p>
        </Numbered>
        <Numbered number={2} title={isPhone ? "Add ShopPilot to it" : "Point it at this picture"}>
          {isPhone ? (
            <>
              <a href={address} className={`${primaryButton} w-full`}>Open my code app</a>
              <details>
                <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-zinc-200">My code app is on another phone</summary>
                {picture}
              </details>
            </>
          ) : (
            <>
              <p>In the app, press + and choose to scan a QR code.</p>
              {picture}
            </>
          )}
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-zinc-200">It does not work</summary>
            <p>Type this key into the app instead, and choose “time-based”:</p>
            <p className="mt-2 select-all break-all rounded-xl bg-zinc-900 p-3 font-mono text-base font-semibold text-strong">{secret.match(/.{1,4}/g)?.join(" ")}</p>
            <div className="mt-3"><RowButton onClick={() => void navigator.clipboard.writeText(secret).then(() => setCopied(true), () => undefined)}>{copied ? "Copied" : "Copy the key"}</RowButton></div>
          </details>
        </Numbered>
        <Numbered number={3} title="Type the code it shows">
          <CodeInput value={code} onChange={setCode} />
        </Numbered>
      </ol>
      <Answer error={error} button="Switch it on" isBusy={isBusy} onStop={onStop} />
    </form>
  );
}

/** Always dark on white: many code apps cannot read it the other way round. */
function QrPicture({ text }: { text: string }) {
  const rows = qrCode(text);
  if (!rows) return null;
  const size = rows.length + 8;
  const path = rows.flatMap((row, y) => row.map((isDark, x) => (isDark ? `M${x + 4} ${y + 4}h1v1h-1z` : ""))).join("");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" role="img" aria-label="QR code for your code app" className="w-full max-w-[240px] rounded-2xl">
      <rect width={size} height={size} fill="#ffffff" />
      <path d={path} fill="#000000" />
    </svg>
  );
}
