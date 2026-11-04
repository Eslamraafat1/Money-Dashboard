import type { Metadata } from "next";
import { CardsView } from "@/features/cards/CardsView";

export const metadata: Metadata = { title: "Cards" };

export default function Page() {
  return <CardsView />;
}
