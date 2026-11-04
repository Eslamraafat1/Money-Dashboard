import type { Metadata } from "next";
import { TransfersView } from "@/features/transfers/TransfersView";

export const metadata: Metadata = { title: "Transfers" };

export default function Page() {
  return <TransfersView />;
}
