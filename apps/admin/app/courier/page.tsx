"use client";

import { say } from "@shoppilot/shared";
import { useEffect, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { ListPage, PageHead, Tabs } from "../components/listParts";
import { getStoredUser } from "../lib/auth";
import { useData } from "../lib/useData";
import type { OrderSummaryResponse } from "../orders/types";
import { CourierMoney } from "./CourierMoney";
import { ParcelsToSend } from "./ParcelsToSend";

export default function CourierPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <CourierDay />
      </AdminLayout>
    </AuthGuard>
  );
}

type Show = "send" | "money";

function CourierDay() {
  const tier = getStoredUser()?.staffTier ?? "owner";
  const [show, setShow] = useState<Show>(() => (new URLSearchParams(window.location.search).get("show") === "money" ? "money" : "send"));
  const counts = useData<OrderSummaryResponse>("/api/orders/summary", 60).data;

  // A refresh and the Back button come back to the same half.
  useEffect(() => window.history.replaceState(null, "", show === "money" ? "/courier?show=money" : "/courier"), [show]);

  return (
    <ListPage isNarrow>
      <PageHead title={say("Courier")}>{say("Send all parcels of today at once, and tick off the cash when the courier pays you.")}</PageHead>
      <Tabs<Show> label="What do you want to do" value={show} onChange={setShow} tabs={[["send", "To send", counts ? counts.confirmedOrders + counts.processingOrders : undefined], ["money", say("Money from the courier")]]} />
      {show === "send" ? <ParcelsToSend may={tier !== "viewer"} /> : <CourierMoney may={tier === "owner" || tier === "manager"} />}
    </ListPage>
  );
}
