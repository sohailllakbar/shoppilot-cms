"use client";

import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { FormPage, FormSection } from "../components/formParts";
import { Loading, Problem } from "../components/listParts";
import { RowButton } from "../components/simpleForm";
import { getApiErrorMessage } from "../lib/api";
import { getImpersonatorSession, getStoredUser } from "../lib/auth";
import { useData } from "../lib/useData";
import { Devices, type SignedInDevice } from "./Devices";
import { PasswordForm } from "./PasswordForm";
import { SecondStep, type SecondStepState } from "./SecondStep";

export default function MyPasswordPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <MySignIn />
      </AdminLayout>
    </AuthGuard>
  );
}

function MySignIn() {
  const isVisiting = Boolean(getImpersonatorSession());
  const { data, error, mutate } = useData<{ secondStep: SecondStepState; devices: SignedInDevice[] }>(isVisiting ? null : "/api/auth/safety");
  if (isVisiting) {
    return (
      <FormPage title="Password and safety">
        <FormSection title="This is not your account"><p className="text-sm leading-6 text-amber-300">You are looking at this store as somebody else. Only they can change how they sign in.</p></FormSection>
      </FormPage>
    );
  }
  return (
    <FormPage title="Password and safety" text="How you sign in, and where. This is only about you.">
      {error ? (
        <div className="space-y-3">
          <Problem>{getApiErrorMessage(error, "This could not be loaded. Please try again.")}</Problem>
          <RowButton onClick={() => void mutate()}>Try again</RowButton>
        </div>
      ) : data ? (
        <>
          <SecondStep state={data.secondStep} email={getStoredUser()?.email ?? ""} reload={mutate} />
          <Devices devices={data.devices} reload={mutate} />
        </>
      ) : <Loading />}
      <PasswordForm onChanged={() => void mutate()} />
    </FormPage>
  );
}
