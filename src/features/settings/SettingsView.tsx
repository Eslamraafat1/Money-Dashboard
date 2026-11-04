"use client";

import { useState } from "react";
import { Bell, Check, Globe, Lock, Monitor, Moon, Palette, RotateCcw, ShieldCheck, SlidersHorizontal, Sun, User } from "lucide-react";
import type { Density, Lang, NotifPrefs, Theme } from "@/lib/types";
import { profileSchema } from "@/lib/schemas";
import { useData } from "@/store/data";
import { useI18n, usePrefs } from "@/store/prefs";
import { PageHeader } from "@/components/PageHeader";
import { ConfirmDialog } from "@/components/ui/misc";
import { Field, Segmented, Switch, validate } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";

const SECTIONS = [
  { id: "profile", icon: User },
  { id: "preferences", icon: SlidersHorizontal },
  { id: "appearance", icon: Palette },
  { id: "language", icon: Globe },
  { id: "notifications", icon: Bell },
  { id: "privacy", icon: Lock },
  { id: "security", icon: ShieldCheck },
] as const;

export function SettingsView() {
  const { t } = useI18n();
  const { prefs, update, resetPrefs } = usePrefs();
  const { reset } = useData();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [profile, setProfile] = useState(prefs.profile);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const v = validate(profileSchema, profile);
    if (!v.ok) return setErrors(v.errors);
    setErrors({});
    update({ profile: v.data });
    toast("success", t("settings.profileSaved"));
  };
  const notif = (k: keyof NotifPrefs) => (v: boolean) => update({ notif: { ...prefs.notif, [k]: v } });

  const themes: { v: Theme; icon: typeof Sun; swatch: string[] }[] = [
    { v: "dark", icon: Moon, swatch: ["#0B1020", "#182238", "#C8F169"] },
    { v: "light", icon: Sun, swatch: ["#F5F3EC", "#FFFFFF", "#C8F169"] },
    { v: "system", icon: Monitor, swatch: ["#0B1020", "#F5F3EC", "#C8F169"] },
  ];

  return (
    <div>
      <PageHeader eyebrow={t("nav.preferences")} title={t("nav.settings")} sub={t("settings.sub")} />
      <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label={t("nav.settings")} className="scroll-x -mx-4 flex gap-1 px-4 lg:sticky lg:top-24 lg:mx-0 lg:h-fit lg:flex-col lg:px-0">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13.5px] font-semibold text-ink2 hover:bg-hover hover:text-ink">
              <s.icon size={16} /> {t(`settings.${s.id}`)}
            </a>
          ))}
        </nav>

        <div className="space-y-6">
          <Section id="profile" title={t("settings.profile")} desc={t("settings.profileDesc")}>
            <form onSubmit={saveProfile} noValidate className="grid gap-4 sm:grid-cols-2">
              <Field label={t("settings.name")} error={errors.name && t(errors.name)}>{(p) => <input {...p} className="input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />}</Field>
              <Field label={t("settings.email")} error={errors.email && t(errors.email)}>{(p) => <input {...p} type="email" className="input" dir="ltr" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />}</Field>
              <Field label={t("settings.phone")} error={errors.phone && t(errors.phone)}>{(p) => <input {...p} className="input" dir="ltr" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />}</Field>
              <Field label={t("settings.city")} error={errors.city && t(errors.city)}>{(p) => <input {...p} className="input" value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} />}</Field>
              <div className="sm:col-span-2"><button type="submit" className="btn btn-primary"><Check size={16} /> {t("common.save")}</button></div>
            </form>
          </Section>

          <Section id="preferences" title={t("settings.preferences")} desc={t("settings.preferencesDesc")}>
            <div className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div><p className="text-[14px] font-semibold">{t("settings.currency")}</p><p className="text-[12.5px] text-ink3">{t("settings.currencyDesc")}</p></div>
              <Segmented id="pcur" ariaLabel={t("settings.currency")} value={prefs.currency} onChange={(v) => update({ currency: v })} options={[{ value: "EGP", label: "EGP" }, { value: "USD", label: "USD" }]} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3">
              <div><p className="text-[14px] font-semibold">{t("settings.density")}</p><p className="text-[12.5px] text-ink3">{t("settings.densityDesc")}</p></div>
              <Segmented id="pden" ariaLabel={t("settings.density")} value={prefs.density} onChange={(v: Density) => update({ density: v })} options={[{ value: "comfortable", label: t("settings.comfortable") }, { value: "compact", label: t("settings.compact") }]} />
            </div>
            <div className="border-t border-line"><Switch checked={prefs.hideBalances} onChange={(v) => update({ hideBalances: v })} label={t("privacy.hide")} description={t("privacy.hideDesc")} /></div>
          </Section>

          <Section id="appearance" title={t("settings.appearance")} desc={t("settings.appearanceDesc")}>
            <div role="radiogroup" aria-label={t("settings.appearance")} className="grid gap-3 sm:grid-cols-3">
              {themes.map((th) => (
                <button key={th.v} role="radio" aria-checked={prefs.theme === th.v} onClick={() => update({ theme: th.v })} className="rounded-2xl border p-3 text-start transition-colors" style={{ borderColor: prefs.theme === th.v ? "var(--accent)" : "var(--border)", background: prefs.theme === th.v ? "var(--accent-soft)" : "var(--surface-2)" }}>
                  <div className="mb-3 flex h-16 overflow-hidden rounded-xl border border-line2">
                    {th.swatch.map((c, i) => <span key={i} className="flex-1" style={{ background: c }} />)}
                  </div>
                  <span className="flex items-center gap-2 text-[13.5px] font-bold"><th.icon size={15} /> {t(`settings.theme.${th.v}`)}</span>
                </button>
              ))}
            </div>
          </Section>

          <Section id="language" title={t("settings.language")} desc={t("settings.languageDesc")}>
            <div role="radiogroup" aria-label={t("settings.language")} className="grid gap-3 sm:grid-cols-2">
              {([["en", "English", "Left-to-right"], ["ar", "العربية", "من اليمين إلى اليسار"]] as [Lang, string, string][]).map(([v, name, sub]) => (
                <button key={v} role="radio" aria-checked={prefs.lang === v} onClick={() => update({ lang: v })} className="flex items-center justify-between rounded-2xl border p-4 text-start" style={{ borderColor: prefs.lang === v ? "var(--accent)" : "var(--border)", background: prefs.lang === v ? "var(--accent-soft)" : "var(--surface-2)" }}>
                  <span><span className="block text-[16px] font-extrabold">{name}</span><span className="text-[12px] text-ink3">{sub}</span></span>
                  {prefs.lang === v && <Check size={18} className="text-accentink" />}
                </button>
              ))}
            </div>
          </Section>

          <Section id="notifications" title={t("settings.notifications")} desc={t("settings.notificationsDesc")}>
            <div className="divide-y divide-[var(--border)]">
              {(["income", "bills", "budget", "goals", "alerts"] as const).map((k) => <Switch key={k} checked={prefs.notif[k]} onChange={notif(k)} label={t(`notif.cat.${k}`)} description={t(`settings.n.${k}`)} />)}
              <Switch checked={prefs.notif.email} onChange={notif("email")} label={t("settings.n.email")} description={t("settings.n.emailDesc")} />
              <Switch checked={prefs.notif.push} onChange={notif("push")} label={t("settings.n.push")} description={t("settings.n.pushDesc")} />
            </div>
          </Section>

          <Section id="privacy" title={t("settings.privacy")} desc={t("settings.privacyDesc")}>
            <div className="divide-y divide-[var(--border)]">
              <Switch checked={prefs.privacy.analytics} onChange={(v) => update({ privacy: { ...prefs.privacy, analytics: v } })} label={t("settings.p.analytics")} description={t("settings.p.analyticsDesc")} />
              <Switch checked={prefs.privacy.personalisation} onChange={(v) => update({ privacy: { ...prefs.privacy, personalisation: v } })} label={t("settings.p.personal")} description={t("settings.p.personalDesc")} />
            </div>
          </Section>

          <Section id="security" title={t("settings.security")} desc={t("settings.securityDesc")}>
            <p className="mb-2 rounded-xl border border-amber/40 bg-amber/10 p-3 text-[12.5px]">{t("settings.securityDemo")}</p>
            <div className="divide-y divide-[var(--border)]">
              <Switch checked={prefs.security.twoFactor} onChange={(v) => update({ security: { ...prefs.security, twoFactor: v } })} label={t("settings.s.2fa")} description={t("settings.s.2faDesc")} />
              <Switch checked={prefs.security.biometric} onChange={(v) => update({ security: { ...prefs.security, biometric: v } })} label={t("settings.s.bio")} description={t("settings.s.bioDesc")} />
              <Switch checked={prefs.security.loginAlerts} onChange={(v) => update({ security: { ...prefs.security, loginAlerts: v } })} label={t("settings.s.alerts")} description={t("settings.s.alertsDesc")} />
            </div>
          </Section>

          <section className="rounded-[20px] border border-neg/30 p-5 md:p-7" aria-labelledby="reset-title">
            <h3 id="reset-title" className="text-lg font-extrabold">{t("settings.reset")}</h3>
            <p className="mt-1 text-[13.5px] text-ink2">{t("settings.resetDesc")}</p>
            <button className="btn btn-danger mt-4" onClick={() => setConfirm(true)}><RotateCcw size={16} /> {t("settings.resetBtn")}</button>
          </section>
        </div>
      </div>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title={t("settings.reset")} body={t("settings.resetConfirm")} confirmLabel={t("settings.resetBtn")} onConfirm={() => { reset(); resetPrefs(); setProfile(prefs.profile); toast("success", t("settings.resetDone")); }} />
    </div>
  );
}

function Section({ id, title, desc, children }: { id: string; title: string; desc: string; children: React.ReactNode }) {
  return (
    <section id={id} className="panel scroll-mt-28 p-5 md:p-7" aria-labelledby={`${id}-t`}>
      <h3 id={`${id}-t`} className="text-lg font-extrabold">{title}</h3>
      <p className="mb-4 mt-1 text-[13.5px] text-ink2">{desc}</p>
      {children}
    </section>
  );
}
