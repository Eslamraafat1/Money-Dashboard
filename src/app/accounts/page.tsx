import type { Metadata } from "next";
import { AccountsView } from "@/features/accounts/AccountsView";

export const metadata: Metadata = { title: "Accounts" };

export default function Page() {
  return <AccountsView />;
}
