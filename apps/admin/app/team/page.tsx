"use client";

import { useRef, useState, type FormEvent } from "react";
import useSWR from "swr";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { AuthGuard } from "../components/AuthGuard";
import { LevelChoice } from "../components/LevelChoice";
import { ListPage, Loading, PageHead, primaryButton, Problem } from "../components/listParts";
import { SignInDetails } from "../components/SignInDetails";
import { Input, RowButton } from "../components/simpleForm";
import { ApiClientError, apiFetch, getApiErrorMessage } from "../lib/api";
import { getStoredUser, getToken } from "../lib/auth";
import { levelName, type Level } from "../lib/levels";
import { writeDate } from "../lib/local";
import { useStoreSettings } from "../lib/useMoney";

type Member = { id: string; name: string; email: string; staffTier: Level | null; isActive: boolean; hasSecondStep: boolean; lastLoginAt: string | null };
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
  const toast = useAdminToast();
  const [error, setError] = useState("");
  const [signIn, setSignIn] = useState<SignIn | null>(null);
  const formRef = useRef<HTMLElement>(null);

  const team = useSWR(["/api/team", getToken()], async ([path]) => (await apiFetch<Team>(path)).data ?? null, { shouldRetryOnError: false });
  const places = team.data?.places;
  const isFull = Boolean(places && places.limit !== null && places.used >= places.limit);
  const myId = getStoredUser()?.id;
  const day = (value: string) => writeDate(value, { day: "numeric", month: "short", year: "numeric", timeZone });

  const clear = () => {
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
      toast.success(done);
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

  const helpWithPhone = async (member: Member) => {
    if (!(await ask({ title: `Has ${member.name} lost their phone?`, text: "Then their password alone is enough to sign in, until they set up a new phone. The lost phone and all their other devices are signed out now. First make sure that it is really them who asks: call them.", yes: "Let them in without a code", danger: true }))) return;
    void change(member, async () => {
      await apiFetch(`/api/team/${member.id}/second-step`, { method: "DELETE" });
      toast.success(`${member.name} can sign in with only the password now.`);
    });
  };

  const loadProblem = !team.error ? "" : team.error instanceof ApiClientError && team.error.status === 403 ? "Only an owner of the store can open this page." : getApiErrorMessage(team.error, "Your team could not be loaded. Please reload the page.");

  return (
    <AuthGuard>
      <AdminLayout>
        <ListPage>
          <PageHead title="Your team" action={team.data && !isFull ? <button type="button" onClick={() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className={`${primaryButton} lg:hidden`}>Add a helper</button> : null}>Give every helper their own sign-in, and choose what they may do. Never share your own password.</PageHead>

          {signIn ? <SignInDetails key={signIn.password} name={signIn.member.name} email={signIn.member.email} password={signIn.password} emailed={signIn.emailed} onClose={() => setSignIn(null)} /> : null}
          {error || loadProblem ? <Problem>{error || loadProblem}</Problem> : null}

          {loadProblem ? null : (
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
              <section aria-label="People in your team" className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
                {places ? <p className="border-b border-zinc-800 px-5 py-4 text-sm font-semibold text-zinc-300">{places.limit === null ? `${places.used} ${places.used === 1 ? "person" : "people"} can sign in` : `${places.used} of ${places.limit} places used`}</p> : <div className="p-4"><Loading /></div>}
                <ul className="divide-y divide-zinc-800">
                  {team.data?.members.map((member) => {
                    const isMe = member.id === myId;
                    const isBusy = busyId === member.id;
                    return (
                      <li key={member.id} className="p-5">
                        <div className="flex items-start justify-between gap-4">
                          <h2 className="min-w-0 break-words text-lg font-semibold text-strong">{member.name}{isMe ? <span className="font-normal text-zinc-400"> (you)</span> : null}</h2>
                          <p className={`shrink-0 text-sm font-semibold leading-7 ${member.isActive ? "text-emerald-300" : "text-amber-300"}`}>{member.isActive ? levelName(member.staffTier) : "Switched off"}</p>
                        </div>
                        <p className="mt-1 break-all text-sm leading-6 text-zinc-400">{member.email}</p>
                        <p className="mt-1 text-sm leading-6 text-zinc-400">{member.lastLoginAt ? `Last signed in on ${day(member.lastLoginAt)}` : "Has not signed in yet"}{member.hasSecondStep ? ", with a code from the phone" : ""}</p>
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
                                {member.hasSecondStep ? <RowButton disabled={isBusy} onClick={() => void helpWithPhone(member)}>Lost their phone</RowButton> : null}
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
                <h2 className="text-xl font-semibold text-strong">Add a helper</h2>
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
        </ListPage>
      </AdminLayout>
    </AuthGuard>
  );
}

const askForOwner = (name: string) => ask({ title: `Make ${name} an owner?`, text: "An owner may do everything in your store. They can also change your team, and even switch you off.", yes: "Make them an owner", danger: true });
