"use client";

import { useRef, useState, type FormEvent } from "react";
import useSWR from "swr";
import { AdminLayout } from "../components/AdminLayout";
import { ask } from "../components/AskWindow";
import { AuthGuard } from "../components/AuthGuard";
import { Input, RowButton } from "../components/simpleForm";
import { ApiClientError, apiFetch, getApiErrorMessage } from "../lib/api";
import { getStoredUser, getToken } from "../lib/auth";
import { levelName, levels, type Level } from "../lib/levels";
import { useStoreSettings } from "../lib/useMoney";

type Member = { id: string; name: string; email: string; staffTier: Level | null; isActive: boolean; lastLoginAt: string | null };
type Team = { members: Member[]; places: { used: number; limit: number | null } };
type SignIn = { member: Member; password: string; emailed: boolean };

const emptyForm = { name: "", email: "", staffTier: "staff" as Level };

const problemOf = (form: typeof emptyForm) => {
  if (form.name.trim().length < 2) return "Write the name of this person.";
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return "Write the email of this person. They sign in with it.";
  return "";
};

export default function TeamPage() {
  const timeZone = useStoreSettings()?.timezone;
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [changing, setChanging] = useState<{ id: string; level: Level } | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [signIn, setSignIn] = useState<SignIn | null>(null);
  const formRef = useRef<HTMLElement>(null);

  const team = useSWR(["/api/team", getToken()], async ([path]) => (await apiFetch<Team>(path)).data ?? null, { shouldRetryOnError: false });
  const places = team.data?.places;
  const isFull = Boolean(places && places.limit !== null && places.used >= places.limit);
  const myId = getStoredUser()?.id;
  const day = (value: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone }).format(new Date(value));

  const clear = () => {
    setMessage("");
    setError("");
  };

  const show = (result: SignIn | null | undefined) => {
    if (!result) return;
    setSignIn(result);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clear();
    const problem = problemOf(form);
    setFormError(problem);
    if (problem || (form.staffTier === "owner" && !(await askForOwner(form.name.trim())))) return;

    setIsSaving(true);
    try {
      const { data } = await apiFetch<SignIn>("/api/team", { method: "POST", body: JSON.stringify({ name: form.name.trim(), email: form.email.trim(), staffTier: form.staffTier }) });
      setForm(emptyForm);
      show(data);
      await team.mutate();
    } catch (cause) {
      setFormError(getApiErrorMessage(cause, "This person could not be added. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  const change = async (member: Member, request: () => Promise<void>) => {
    setBusyId(member.id);
    clear();
    try {
      await request();
      setChanging(null);
    } catch (cause) {
      setError(getApiErrorMessage(cause, `${member.name} could not be changed. Please try again.`));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      await team.mutate();
      setBusyId("");
    }
  };

  const update = (member: Member, body: { staffTier: Level } | { isActive: boolean }, done: string) =>
    change(member, async () => {
      await apiFetch(`/api/team/${member.id}`, { method: "PATCH", body: JSON.stringify(body) });
      // A password that is still on the screen no longer helps somebody who was switched off.
      if ("isActive" in body && !body.isActive && signIn?.member.id === member.id) setSignIn(null);
      setMessage(done);
    });

  const saveLevel = async (member: Member, level: Level) => {
    if (level === "owner" && !(await askForOwner(member.name))) return;
    void update(member, { staffTier: level }, `${member.name} is now: ${levelName(level)}.`);
  };

  const switchOff = async (member: Member) => {
    if (!(await ask({ title: `Switch off ${member.name}?`, text: "They are signed out now and cannot sign in. Their work stays. You can switch them on again.", yes: "Switch off", danger: true }))) return;
    void update(member, { isActive: false }, `${member.name} cannot sign in any more.`);
  };

  const newPassword = async (member: Member) => {
    if (!(await ask({ title: `New password for ${member.name}?`, text: "The old password stops working, and they have to sign in again.", yes: "Make a new password" }))) return;
    void change(member, async () => show((await apiFetch<SignIn>(`/api/team/${member.id}/new-password`, { method: "POST" })).data));
  };

  const loadProblem = !team.error ? "" : team.error instanceof ApiClientError && team.error.status === 403 ? "Only an owner of the store can open this page." : getApiErrorMessage(team.error, "Your team could not be loaded. Please reload the page.");

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1400px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-admin-heading text-3xl font-semibold tracking-tight text-white sm:text-4xl">Your team</h1>
              <p className="mt-3 max-w-3xl text-base leading-7 text-zinc-400">Give every helper their own sign-in, and choose what they may do. Never share your own password.</p>
            </div>
            {team.data && !isFull ? <button type="button" onClick={() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className="min-h-12 w-full rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 sm:w-auto lg:hidden">Add a helper</button> : null}
          </header>

          {signIn ? <SignInDetails key={signIn.password} signIn={signIn} onClose={() => setSignIn(null)} /> : null}
          {message ? <p role="status" className="rounded-2xl border border-emerald-900/50 bg-emerald-950/50 px-4 py-3 text-sm font-semibold leading-6 text-emerald-400">{message}</p> : null}
          {error || loadProblem ? <p role="alert" className="rounded-2xl border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm font-semibold leading-6 text-red-400">{error || loadProblem}</p> : null}

          {loadProblem ? null : (
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
              <section aria-label="People in your team" className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
                {places ? <p className="border-b border-zinc-800 px-5 py-4 text-sm font-semibold text-zinc-300">{places.limit === null ? `${places.used} ${places.used === 1 ? "person" : "people"} can sign in` : `${places.used} of ${places.limit} places used`}</p> : <p className="px-5 py-14 text-center text-sm text-zinc-400">Loading your team...</p>}
                <ul className="divide-y divide-zinc-800">
                  {team.data?.members.map((member) => {
                    const isMe = member.id === myId;
                    const isBusy = busyId === member.id;
                    return (
                      <li key={member.id} className="p-5">
                        <div className="flex items-start justify-between gap-4">
                          <h2 className="min-w-0 break-words text-lg font-semibold text-white">{member.name}{isMe ? <span className="font-normal text-zinc-400"> (you)</span> : null}</h2>
                          <p className={`shrink-0 text-sm font-semibold leading-7 ${member.isActive ? "text-emerald-300" : "text-amber-300"}`}>{member.isActive ? levelName(member.staffTier) : "Switched off"}</p>
                        </div>
                        <p className="mt-1 break-all text-sm leading-6 text-zinc-400">{member.email}</p>
                        <p className="mt-1 text-sm leading-6 text-zinc-400">{member.lastLoginAt ? `Last signed in on ${day(member.lastLoginAt)}` : "Has not signed in yet"}</p>
                        {isMe ? null : changing?.id === member.id ? (
                          <div className="mt-4 space-y-4">
                            <LevelChoice name={`level-${member.id}`} value={changing.level} onChange={(level) => setChanging({ id: member.id, level })} />
                            <div className="flex flex-wrap gap-2">
                              <button type="button" disabled={isBusy || changing.level === member.staffTier} onClick={() => void saveLevel(member, changing.level)} className="min-h-11 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400">{isBusy ? "Saving..." : "Save"}</button>
                              <RowButton onClick={() => setChanging(null)}>Cancel</RowButton>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {member.isActive ? (
                              <>
                                <RowButton disabled={isBusy} onClick={() => setChanging({ id: member.id, level: member.staffTier ?? "viewer" })}>What they may do</RowButton>
                                <RowButton disabled={isBusy} onClick={() => void newPassword(member)}>New password</RowButton>
                                <RowButton danger disabled={isBusy} onClick={() => void switchOff(member)}>Switch off</RowButton>
                              </>
                            ) : (
                              <RowButton disabled={isBusy || isFull} onClick={() => void update(member, { isActive: true }, `${member.name} can sign in again.`)}>{isBusy ? "One moment..." : "Switch on"}</RowButton>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section ref={formRef} aria-label="Add a helper" className="scroll-mt-24 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 lg:sticky lg:top-24">
                <h2 className="text-xl font-semibold text-white">Add a helper</h2>
                {isFull ? (
                  <p className="mt-3 text-sm leading-6 text-zinc-400">All {places?.limit} places of your plan are used. Switch off somebody who no longer helps you, or ask the person who set up your store for a bigger plan.</p>
                ) : (
                  <form className="mt-5 space-y-5" onSubmit={(event) => void add(event)} noValidate>
                    <Input label="Name" value={form.name} onChange={(name) => setForm((current) => ({ ...current, name }))} autoComplete="off" placeholder="For example: Sana" />
                    <Input label="Email" type="email" hint="They sign in with it." value={form.email} onChange={(email) => setForm((current) => ({ ...current, email }))} autoComplete="off" placeholder="sana@example.com" />
                    <LevelChoice name="new-level" value={form.staffTier} onChange={(staffTier) => setForm((current) => ({ ...current, staffTier }))} />
                    {formError ? <p role="alert" className="text-sm font-semibold leading-6 text-red-400">{formError}</p> : null}
                    <button type="submit" disabled={isSaving || !team.data} className="min-h-12 w-full rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400">{isSaving ? "Adding..." : "Add this helper"}</button>
                    <p className="text-sm leading-6 text-zinc-400">You get a password for them on the next screen.</p>
                  </form>
                )}
              </section>
            </div>
          )}
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

const askForOwner = (name: string) => ask({ title: `Make ${name} an owner?`, text: "An owner may do everything in your store. They can also change your team, and even switch you off.", yes: "Make them an owner", danger: true });

function LevelChoice({ name, value, onChange }: { name: string; value: Level; onChange: (level: Level) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-zinc-300">What may they do?</legend>
      <div className="space-y-2">
        {levels.map((level) => (
          <label key={level.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition focus-within:ring-2 focus-within:ring-emerald-500/40 ${value === level.id ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-700 hover:border-zinc-500"}`}>
            <input type="radio" name={name} value={level.id} checked={value === level.id} onChange={() => onChange(level.id)} className="mt-1 h-4 w-4 shrink-0 accent-emerald-500" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-white">{level.name}</span>
              <span className="mt-0.5 block text-sm leading-6 text-zinc-400">{level.text}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Shown once: the password is not kept anywhere in a form that can be read again. */
function SignInDetails({ signIn: { member, password, emailed }, onClose }: { signIn: SignIn; onClose: () => void }) {
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const address = `${window.location.origin}/login`;
  const copy = () => void navigator.clipboard.writeText(`Hello ${member.name}, here is your sign-in for our store.\n\nPage: ${address}\nEmail: ${member.email}\nPassword: ${password}\n\nPlease choose your own password after you sign in.`).then(() => setCopied("yes"), () => setCopied("no"));
  const rows: Array<[label: string, value: string]> = [["Page", address], ["Email", member.email], ["Password", password]];

  return (
    <section aria-label={`Sign-in for ${member.name}`} role="status" className="rounded-3xl border border-emerald-500/40 bg-emerald-500/10 p-5">
      <h2 className="break-words text-xl font-semibold text-white">Sign-in for {member.name}</h2>
      <p className="mt-2 text-sm leading-6 text-emerald-100">{emailed ? "We sent it by email too. " : "Send it to them now, for example on WhatsApp. "}You see this password only once.</p>
      <dl className="mt-4 space-y-3 rounded-2xl bg-zinc-950 p-4">
        {rows.map(([label, value]) => (
          <div key={label} className="sm:flex sm:gap-4">
            <dt className="text-sm text-zinc-400 sm:w-24 sm:shrink-0">{label}</dt>
            <dd className={`select-all break-all text-base text-white ${label === "Password" ? "font-mono font-semibold" : ""}`}>{value}</dd>
          </div>
        ))}
      </dl>
      {copied === "no" ? <p role="alert" className="mt-3 text-sm leading-6 text-amber-200">Your browser did not let us copy. Please select the text above.</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={copy} className="min-h-11 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400">{copied === "yes" ? "Copied" : "Copy as a message"}</button>
        <RowButton onClick={onClose}>I have sent it</RowButton>
      </div>
    </section>
  );
}
