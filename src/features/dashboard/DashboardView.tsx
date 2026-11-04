"use client";

import { useEffect, useState } from "react";
import { formatDate } from "@/lib/format";
import { DEMO_TODAY } from "@/lib/constants";
import { useI18n, usePrefs } from "@/store/prefs";
import { PageHeader } from "@/components/PageHeader";
import { PulseActivity } from "@/components/charts/PulseActivity";
import { SectionTitle } from "@/components/ui/misc";
import { Reveal } from "@/components/ui/Reveal";
import { TimeMachine } from "./TimeMachine";
import { MoneyFlow } from "./MoneyFlow";
import { FutureYou } from "./FutureYou";
import { NetWorthHero, FinancialOverview } from "./Hero";
import {
  AccountsSummary,
  BudgetProgress,
  GoalsMini,
  HealthStrip,
  IncomeVsExpenses,
  InsightsStrip,
  QuickActions,
  RecentTransactions,
  UpcomingPayments,
} from "./Widgets";

export function DashboardView() {
  const { t, lang } = useI18n();
  const { prefs } = usePrefs();
  const [part, setPart] = useState<"morning" | "afternoon" | "evening">("evening");
  useEffect(() => {
    const h = new Date().getHours();
    setPart(h < 12 ? "morning" : h < 18 ? "afternoon" : "evening");
  }, []);
  const first = prefs.profile.name.split(" ")[0];

  return (
    <div>
      <PageHeader
        display
        eyebrow={`${formatDate(DEMO_TODAY, lang, "long")}`}
        title={t(`dash.greet.${part}`, { name: first })}
        sub={t("dash.sub")}
        actions={<QuickActions />}
      />

      <div className="grid gap-5 lg:grid-cols-12">
        <Reveal className="lg:col-span-12"><HealthStrip /></Reveal>
        <Reveal className="lg:col-span-8" delay={0.08}><NetWorthHero /></Reveal>
        <Reveal className="lg:col-span-4" delay={0.16}><FinancialOverview /></Reveal>

        <Reveal className="lg:col-span-8"><section className="panel h-full p-5 md:p-7" aria-label={t("pulse.title")}>
          <SectionTitle index="∿" title={t("pulse.title")} sub={t("pulse.sub")} />
          <PulseActivity />
        </section></Reveal>
        <Reveal className="lg:col-span-4"><AccountsSummary /></Reveal>

        <Reveal className="lg:col-span-12"><TimeMachine /></Reveal>
        <Reveal className="lg:col-span-7"><MoneyFlow /></Reveal>
        <Reveal className="lg:col-span-5"><FutureYou /></Reveal>

        <Reveal className="lg:col-span-5"><IncomeVsExpenses /></Reveal>
        <Reveal className="lg:col-span-7"><RecentTransactions /></Reveal>

        <Reveal className="lg:col-span-4"><BudgetProgress /></Reveal>
        <Reveal className="lg:col-span-4"><GoalsMini /></Reveal>
        <Reveal className="lg:col-span-4"><UpcomingPayments /></Reveal>

        <Reveal className="lg:col-span-12"><InsightsStrip /></Reveal>
      </div>
    </div>
  );
}
