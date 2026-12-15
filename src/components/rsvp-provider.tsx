"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { loginHref } from "@/lib/login-href";
import type { Attendee, Counts, MineRsvp, RsvpStatus } from "@/lib/types";

type Profile = { nickname: string; xHandle: string };

type AuthUser = { name: string; username: string; image: string };
type Auth = { ready: boolean; enabled: boolean; user: AuthUser | null };

type Sheet = { eventId: string; status: RsvpStatus; archive?: boolean } | null;

type RsvpContextValue = {
  ready: boolean;
  profile: Profile | null;
  auth: Auth;
  logout: () => void;
  mine: Record<string, MineRsvp>;
  counts: Record<string, Counts>;
  attendees: Record<string, Attendee[]>;
  pendingId: string | null;
  act: (eventId: string, status: RsvpStatus, archive?: boolean) => void;
  cancel: (eventId: string) => void;
  editProfile: (eventId: string, status: RsvpStatus) => void;
};

const RsvpContext = createContext<RsvpContextValue | null>(null);
const TOKEN_KEY = "anikura.token";
const PROFILE_KEY = "anikura.profile";
const PREVIEW_KEY = "anikura.preview.rsvps";
const XUSER_KEY = "anikura.xuser";

/** Forget the guest profile if it is a copy of the X account's name/handle, keeping the browser's guest identity. */
function clearAccountCache() {
  try {
    const account = (localStorage.getItem(XUSER_KEY) || "").toLowerCase();
    const saved = localStorage.getItem(PROFILE_KEY);
    if (saved && account) {
      const parsed = JSON.parse(saved) as Profile;
      if ((parsed.xHandle || "").replace(/^@/, "").toLowerCase() === account) localStorage.removeItem(PROFILE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}
const previewMode = process.env.NEXT_PUBLIC_STATIC_PREVIEW === "1";

function readPreview(): MineRsvp[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(PREVIEW_KEY) || "[]") as MineRsvp[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function previewState(rows: MineRsvp[]) {
  const mine: Record<string, MineRsvp> = {};
  const counts: Record<string, Counts> = {};
  const attendees: Record<string, Attendee[]> = {};
  for (const row of rows) {
    mine[row.eventId] = row;
    counts[row.eventId] = {
      going: row.status === "going" ? 1 : 0,
      interested: row.status === "interested" ? 1 : 0,
    };
    attendees[row.eventId] = [
      {
        nickname: row.nickname,
        xHandle: row.xHandle,
        avatarUrl: row.avatarUrl ?? "",
        verified: false,
        status: row.status,
        createdAt: "",
      },
    ];
  }
  return { mine, counts, attendees };
}

export function useRsvp() {
  const value = useContext(RsvpContext);
  if (!value) throw new Error("RsvpProvider が必要です");
  return value;
}

export function RsvpProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [auth, setAuth] = useState<Auth>({ ready: false, enabled: false, user: null });
  const [mine, setMine] = useState<Record<string, MineRsvp>>({});
  const [counts, setCounts] = useState<Record<string, Counts>>({});
  const [attendees, setAttendees] = useState<Record<string, Attendee[]>>({});
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [nick, setNick] = useState("");
  const [handle, setHandle] = useState("");
  const [toast, setToast] = useState("");
  const [sheetError, setSheetError] = useState("");
  const tokenRef = useRef("");
  const honeyRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      token = crypto.randomUUID();
      localStorage.setItem(TOKEN_KEY, token);
    }
    tokenRef.current = token;
    if (previewMode) {
      const saved = localStorage.getItem(PROFILE_KEY);
      const profileJson = saved;
      queueMicrotask(() => {
        if (profileJson) {
          try {
            const parsed = JSON.parse(profileJson) as Profile;
            if (parsed.nickname) setProfile(parsed);
          } catch {
            localStorage.removeItem(PROFILE_KEY);
          }
        }
        const stored = previewState(readPreview());
        setMine(stored.mine);
        setCounts(stored.counts);
        setAttendees(stored.attendees);
        setAuth({ ready: true, enabled: false, user: null });
        setReady(true);
      });
      return;
    }
    if (new URLSearchParams(window.location.search).get("login") === "failed") {
      queueMicrotask(() => setToast("Xログインに失敗しました。もう一度お試しください。"));
      const url = new URL(window.location.href);
      url.searchParams.delete("login");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
    fetch("/api/auth/session")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { enabled?: boolean; user?: AuthUser | null } | null) => {
        if (data?.user) {
          try {
            localStorage.setItem(XUSER_KEY, data.user.username);
          } catch {
            // ignore
          }
        } else if (data) {
          // Session is gone (logged out or expired): drop anything cached from the account.
          clearAccountCache();
          setProfile((current) => {
            const saved = localStorage.getItem(PROFILE_KEY);
            return saved ? current : null;
          });
        }
        setAuth({ ready: true, enabled: Boolean(data?.enabled), user: data?.user ?? null });
      })
      .catch(() => setAuth({ ready: true, enabled: false, user: null }));
    fetch("/api/rsvp/mine", { headers: { "x-browser-token": token } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { rsvps?: MineRsvp[] } | null) => {
        // Read now (not at mount): the session check may have cleared a profile copied from an X account.
        const saved = localStorage.getItem(PROFILE_KEY);
        if (saved) {
          try {
            const parsed = JSON.parse(saved) as Profile;
            if (parsed.nickname) setProfile(parsed);
          } catch {
            localStorage.removeItem(PROFILE_KEY);
          }
        } else if (data?.rsvps?.[0]) {
          const recovered = {
            nickname: data.rsvps[0].nickname,
            xHandle: data.rsvps[0].xHandle,
          };
          setProfile(recovered);
          localStorage.setItem(PROFILE_KEY, JSON.stringify(recovered));
        }
        if (!data?.rsvps) return;
        const next: Record<string, MineRsvp> = {};
        for (const row of data.rsvps) next[row.eventId] = row;
        setMine(next);
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function openSheet(eventId: string, status: RsvpStatus, archive = false) {
    setNick(profile?.nickname ?? "");
    setHandle(profile?.xHandle ? `@${profile.xHandle}` : "");
    setSheetError("");
    setSheet({ eventId, status, archive });
  }

  async function send(eventId: string, status: RsvpStatus, nextProfile: Profile, archive = false) {
    setPendingId(eventId);
    setToast("");
    if (previewMode) {
      const next = readPreview().filter((row) => row.eventId !== eventId);
      next.push({ eventId, status, nickname: nextProfile.nickname, xHandle: nextProfile.xHandle });
      localStorage.setItem(PREVIEW_KEY, JSON.stringify(next));
      const stored = previewState(next);
      setMine(stored.mine);
      setCounts(stored.counts);
      setAttendees(stored.attendees);
      setToast(archive ? "ARCHIVE に追加しました" : status === "going" ? "JOIN しました" : "CHECK しました");
      setSheet(null);
      setPendingId(null);
      return;
    }
    try {
      const res = await fetch("/api/rsvp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-browser-token": tokenRef.current,
        },
        body: JSON.stringify({
          eventId,
          status,
          nickname: nextProfile.nickname,
          xHandle: nextProfile.xHandle,
          company_website: honeyRef.current?.value ?? "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "送信できませんでした。");
      if (data.ignored) return;
      setMine((current) => ({
        ...current,
        [eventId]: {
          eventId,
          status,
          nickname: nextProfile.nickname,
          xHandle: nextProfile.xHandle,
        },
      }));
      if (data.counts) setCounts((current) => ({ ...current, [eventId]: data.counts }));
      if (data.attendees) setAttendees((current) => ({ ...current, [eventId]: data.attendees }));
      setToast(archive ? "ARCHIVE に追加しました" : status === "going" ? "JOIN しました" : "CHECK しました");
      setSheet(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "送信できませんでした。";
      if (sheet) setSheetError(message);
      else setToast(message);
    } finally {
      setPendingId(null);
    }
  }

  const value: RsvpContextValue = {
      ready,
      profile,
      auth,
      logout() {
        void fetch("/api/auth/logout", { method: "POST" }).finally(() => {
          clearAccountCache();
          window.location.reload();
        });
      },
      mine,
      counts,
      attendees,
      pendingId,
      act(eventId, status, archive = false) {
        if (auth.user) {
          void send(eventId, status, { nickname: auth.user.name, xHandle: auth.user.username }, archive);
          return;
        }
        if (!profile?.nickname) {
          openSheet(eventId, status, archive);
          return;
        }
        void send(eventId, status, profile);
      },
      editProfile(eventId, status) {
        openSheet(eventId, status);
      },
      cancel(eventId) {
        void (async () => {
          setPendingId(eventId);
          if (previewMode) {
            const next = readPreview().filter((row) => row.eventId !== eventId);
            localStorage.setItem(PREVIEW_KEY, JSON.stringify(next));
            const stored = previewState(next);
            setMine(stored.mine);
            setCounts((current) => ({ ...current, ...stored.counts, [eventId]: stored.counts[eventId] ?? { going: 0, interested: 0 } }));
            setAttendees((current) => ({ ...current, [eventId]: stored.attendees[eventId] ?? [] }));
            setToast("参加表明を取り消しました");
            setPendingId(null);
            return;
          }
          try {
            const res = await fetch("/api/rsvp", {
              method: "DELETE",
              headers: {
                "content-type": "application/json",
                "x-browser-token": tokenRef.current,
              },
              body: JSON.stringify({ eventId, company_website: honeyRef.current?.value ?? "" }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "取り消せませんでした。");
            setMine((current) => {
              const next = { ...current };
              delete next[eventId];
              return next;
            });
            if (data.counts) setCounts((current) => ({ ...current, [eventId]: data.counts }));
            if (data.attendees) setAttendees((current) => ({ ...current, [eventId]: data.attendees }));
            setToast("参加表明を取り消しました");
          } catch (error) {
            setToast(error instanceof Error ? error.message : "取り消せませんでした。");
          } finally {
            setPendingId(null);
          }
        })();
      },
  };

  return (
    <RsvpContext.Provider value={value}>
      <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
        <label>
          確認用
          <input ref={honeyRef} tabIndex={-1} autoComplete="off" name="company_website" defaultValue="" />
        </label>
      </div>
      {children}
      {sheet ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <button
            type="button"
            className="absolute inset-0 bg-black/60"
            aria-label="閉じる"
            onClick={() => setSheet(null)}
          />
          <form
            className="sheet-in relative z-10 w-full max-w-md rounded-t-[28px] border border-white/10 bg-[#1a1724] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-[28px]"
            onSubmit={(event) => {
              event.preventDefault();
              const nickname = nick.trim();
              if (!nickname) {
                setSheetError("ニックネームを入力してください。");
                return;
              }
              const nextProfile = { nickname, xHandle: handle.trim().replace(/^@/, "") };
              localStorage.setItem(PROFILE_KEY, JSON.stringify(nextProfile));
              setProfile(nextProfile);
              void send(sheet.eventId, sheet.status, nextProfile, sheet.archive);
            }}
          >
            <p className="font-display text-2xl">
              {sheet.archive ? "ARCHIVE" : sheet.status === "going" ? "JOIN" : "CHECK"}
            </p>
            <p className="mt-1 text-sm text-[#d5d0e0]">ニックネームだけ。ログインは不要です。</p>
            {auth.enabled ? (
              <a href={loginHref()} className="btn btn-line mt-3 w-full">
                𝕏 でログイン（次から入力不要・アイコン表示）
              </a>
            ) : null}
            <label className="mt-4 block">
              <span className="label">ニックネーム</span>
              <input className="field" value={nick} onChange={(event) => setNick(event.target.value)} maxLength={24} required autoFocus />
            </label>
            <label className="mt-3 block">
              <span className="label">X ID（任意）</span>
              <input
                className="field"
                value={handle}
                onChange={(event) => setHandle(event.target.value)}
                placeholder="@name"
                maxLength={16}
                autoComplete="off"
              />
            </label>
            {sheetError ? <p className="mt-3 text-sm text-[#ffb4c8]">{sheetError}</p> : null}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-line" onClick={() => setSheet(null)}>
                閉じる
              </button>
              <button type="submit" className="btn btn-solid" disabled={pendingId === sheet.eventId}>
                表明する
              </button>
            </div>
          </form>
        </div>
      ) : null}
      {toast ? (
        <p
          role="status"
          className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 mx-auto max-w-md rounded-2xl bg-[#f7f4ef] px-4 py-3 text-center text-sm font-bold text-[#1a0a12] shadow-lg"
        >
          {toast}
        </p>
      ) : null}
    </RsvpContext.Provider>
  );
}
