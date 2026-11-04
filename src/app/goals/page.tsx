import type { Metadata } from "next";
import { GoalsView } from "@/features/goals/GoalsView";

export const metadata: Metadata = { title: "Savings goals" };

export default function Page() {
  return <GoalsView />;
}
