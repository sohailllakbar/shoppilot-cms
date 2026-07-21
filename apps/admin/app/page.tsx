import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Opening Admin Workspace",
  description: "Redirecting to the ShopPilot CMS login workspace.",
};

export default function HomePage() {
  redirect("/login");
}
