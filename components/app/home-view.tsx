"use client";

import { useState } from "react";
import { Check, CircleDot, Compass, Heart, Layers, Loader2, Rocket, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePiAuth } from "@/contexts/pi-auth-context";
import { useI18n, type Dict } from "@/lib/i18n";
import { createProfile, verifyPassword, type Profile } from "@/lib/music/storage";
import { cn } from "@/lib/utils";
import { Hero3D } from "./hero-3d";
import { TopBar } from "./top-bar";

const SECTIONS: { icon: typeof Heart; title: keyof Dict; body: keyof Dict }[] = [
  { icon: Layers, title: "sPiTitle", body: "sPiBody" },
  { icon: Compass, title: "sMissionTitle", body: "sMissionBody" },
  { icon: Rocket, title: "sVisionTitle", body: "sVisionBody" },
  { icon: Heart, title: "sBenefitTitle", body: "sBenefitBody" },
  { icon: CircleDot, title: "sStartTitle", body: "sStartBody" },
];

function Status({ ok, text }: { ok: boolean; text: string }) {
  return (
    <span className={cn("flex items-center gap-1 text-xs", ok ? "text-primary" : "text-muted-foreground")}>
      {ok ? <Check className="size-3.5" /> : <CircleDot className="size-3.5" />}
      {text}
    </span>
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function HomeView({
  profile,
  profileLoading,
  onEnter,
}: {
  profile: Profile | null;
  profileLoading: boolean;
  onEnter: (p: Profile) => void;
}) {
  const { t } = useI18n();
  const { user } = usePiAuth();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const returning = !!profile;
  const emailValue = returning ? profile.email : email;
  const piOk = !!user?.username;
  const emailOk = EMAIL_RE.test(emailValue.trim());
  const pwOk = pw.length >= 8;
  const pw2Ok = returning || (pw2.length > 0 && pw2 === pw);
  const ready = piOk && emailOk && pwOk && pw2Ok && !profileLoading;

  async function enter() {
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    try {
      if (profile) {
        if (!(await verifyPassword(profile, pw))) {
          setError(t("stWrong"));
          return;
        }
        onEnter(profile);
      } else {
        onEnter(await createProfile(email, pw));
      }
    } catch {
      setError("Error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-dvh bg-background">
      <TopBar help="home" />
      <main className="mx-auto flex max-w-2xl flex-col gap-8 px-4 pb-40 pt-5">
        <section className="flex flex-col gap-4">
          <Hero3D label={t("heroAlt")} />
          <div className="text-center">
            <h1 className="text-balance text-2xl font-bold tracking-tight">Jsc343 AI Edits</h1>
            <p className="mt-1 text-pretty text-sm text-muted-foreground">{t("tagline")}</p>
          </div>
        </section>

        <section className="flex flex-col gap-3">
          {SECTIONS.map(({ icon: Icon, title, body }) => (
            <article key={title} className="flex gap-4 rounded-xl border border-border bg-card p-4">
              <div className="flex size-16 shrink-0 items-center justify-center rounded-lg border border-primary/40 bg-background text-primary">
                <Icon className="size-8" strokeWidth={1.5} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold">{t(title)}</h2>
                <p className="mt-1 text-pretty text-sm leading-relaxed text-muted-foreground">{t(body)}</p>
              </div>
            </article>
          ))}
        </section>

        <section className="flex flex-col gap-3 rounded-xl border border-primary/40 bg-card p-4">
          <h2 className="text-base font-semibold">{t("piNetTitle")}</h2>
          <div className="flex gap-3">
            <Users className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-medium">{t("piTeamTitle")}</h3>
              <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{t("piTeamBody")}</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Wallet className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-medium">{t("memberTitle")}</h3>
              <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{t("memberBody")}</p>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
          <h2 className="text-base font-semibold">{t("loginTitle")}</h2>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pi-user">{t("fPi")}</Label>
            <Input id="pi-user" value={user?.username ?? ""} readOnly aria-readonly="true" />
            <Status ok={piOk} text={piOk ? t("stOk") : t("stTodo")} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">{t("fEmail")}</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={emailValue}
              readOnly={returning}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
            <Status ok={emailOk} text={emailOk ? t("stPending") : emailValue ? t("stBad") : t("stTodo")} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pw">{t("fPass")}</Label>
            <Input
              id="pw"
              type="password"
              autoComplete={returning ? "current-password" : "new-password"}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
            />
            <Status ok={pwOk} text={pwOk ? t("stOk") : pw ? t("stShort") : t("stTodo")} />
          </div>
          {!returning && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pw2">{t("fPass2")}</Label>
              <Input id="pw2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
              <Status ok={pw2Ok} text={pw2Ok ? t("stOk") : pw2 ? t("stMismatch") : t("stTodo")} />
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button
            size="lg"
            onClick={enter}
            disabled={!ready || busy}
            className={cn("w-full text-base font-semibold", !ready && "bg-secondary text-muted-foreground hover:bg-secondary")}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            {t("enter")}
          </Button>
          {!ready && <p className="text-center text-xs text-muted-foreground">{t("enterHint")}</p>}
        </section>
      </main>
    </div>
  );
}
