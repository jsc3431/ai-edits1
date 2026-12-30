"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { Spinner } from "@/components/ui/spinner";
import { usePiAuth } from "@/contexts/pi-auth-context";
import { I18nProvider } from "@/lib/i18n";
import { isAdmin } from "@/lib/music/catalog";
import { newProject } from "@/lib/music/notation";
import { decodeShare, loadPrefs, loadProfile, savePrefs, type Profile } from "@/lib/music/storage";
import type { Project } from "@/lib/music/types";
import { AssistantView } from "@/components/app/assistant-view";
import { AutoTranslate } from "@/components/app/auto-translate";
import { EditorView } from "@/components/app/editor-view";
import { HomeView } from "@/components/app/home-view";
import { HubView, type Dest, type EditorMode } from "@/components/app/hub-view";
import { PercussionPractice } from "@/components/app/percussion-practice";
import { InstrumentPractice } from "@/components/app/instrument-practice";
import { FoleyCollect, VoiceRecord } from "@/components/app/record-views";
import { KaraokePicker } from "@/components/app/karaoke-picker";
import { AdminView, WorksView } from "@/components/app/works-view";

type Screen = { name: "home" } | { name: "hub" } | { name: Dest } | { name: "edit"; mode: EditorMode; project: Project; key: number };

function Shell() {
  const { user } = usePiAuth();
  const { data: profile, isLoading } = useSWR(user ? "profile" : null, loadProfile);
  const [entered, setEntered] = useState<Profile | null>(null);
  const [screen, setScreen] = useState<Screen>({ name: "home" });
  const [shared, setShared] = useState<Project | null>(null);
  const [sharedChecked, setSharedChecked] = useState(false);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("s");
    if (!token) {
      setSharedChecked(true);
      return;
    }
    void decodeShare(token).then((p) => {
      setShared(p);
      setSharedChecked(true);
    });
  }, []);

  if (!sharedChecked) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (shared) {
    return (
      <EditorView
        initial={shared}
        mode="manual"
        readOnly
        onBack={() => {
          window.history.replaceState(null, "", window.location.pathname);
          setShared(null);
        }}
      />
    );
  }

  const admin = isAdmin(user?.username, entered?.email);
  const toHub = () => setScreen({ name: "hub" });

  if (screen.name === "home" || !entered) {
    return (
      <HomeView
        profile={profile ?? null}
        profileLoading={isLoading}
        onEnter={(p) => {
          setEntered(p);
          setScreen({ name: "hub" });
        }}
      />
    );
  }

  switch (screen.name) {
    case "hub":
      return (
        <HubView
          admin={admin}
          username={user?.username ?? ""}
          onGo={(d) => {
            if (d === "manual" || d === "paste" || d === "scan" || d === "listen" || d === "ai") {
              setScreen({ name: "edit", mode: d, project: newProject(), key: Date.now() });
            } else if (d === "admin" && !admin) {
              return;
            } else setScreen({ name: d });
          }}
        />
      );
    case "edit":
      return <EditorView key={screen.key} initial={screen.project} mode={screen.mode} onBack={toHub} />;
    case "works":
      return <WorksView onBack={toHub} onOpen={(p) => setScreen({ name: "edit", mode: "manual", project: p, key: Date.now() })} />;
    case "pinst":
      return <InstrumentPractice onBack={toHub} />;
    case "prhythm":
      return <PercussionPractice onBack={toHub} />;
    case "drumlearn":
      return <PercussionPractice onBack={toHub} initialDanceId="Rock and Roll" />;
    case "voice":
      return <VoiceRecord onBack={toHub} />;
    case "karaoke":
      return (
        <VoiceRecord
          onBack={toHub}
          title="卡拉OK"
          intro="選一首歌，或輸入歌名與歌詞請 AI 編曲，再跟著伴奏唱並錄下來。"
          renderPicker={(onPick) => <KaraokePicker onPick={onPick} />}
        />
      );
    case "foley":
      return <FoleyCollect onBack={toHub} />;
    case "assistant":
      return <AssistantView onBack={toHub} />;
    case "admin":
      return admin ? <AdminView onBack={toHub} /> : null;
    default:
      return null;
  }
}

export default function Page() {
  const { user } = usePiAuth();
  const { data: prefs, isLoading } = useSWR(user ? "prefs" : null, loadPrefs);

  if (user && isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <I18nProvider initialLang={prefs?.lang ?? "zh-TW"} onChange={(l) => void savePrefs({ lang: l }).catch(() => undefined)}>
      <AutoTranslate />
      <Shell />
    </I18nProvider>
  );
}
