import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AuthForm from "./AuthForm";
import ErrorPage, { OpenAir } from "./ErrorPage.jsx";
import { useAuth } from "./AuthContext";
import { useCanSeeTeensAdults, useCanSeeTeensAdultsStories, isTeensAdultsPath } from "./audienceAccess";
import { bookAgeTrack, storyIdFromPath } from "./bookAgeTrack";
import LoadingScreen from "./LoadingScreen.jsx";

// Wraps every route. Lesson and activity pages that belong to a paid category
// open only when the account's current plan covers them, so pasting a direct
// link after a trial ends no longer gets anyone in. Category pages that live
// inside the Library already show their own lock screen; this covers the
// standalone players and hubs. The lesson content itself still ships in the
// app bundle, so this is a gate for ordinary use, not encryption.

const RANK = { free: 0, pro: 1, pro_plus: 2 };

const PRO_PREFIXES = [
  "/library/grammar/",
  "/library/vocabulary/",
  "/library/stress",
  "/library/writing/",
  "/library/listening/",
  "/library/forge",
  "/library/relay",
  "/library/ascend",
  "/library/bridge",
  "/library/derive",
  "/library/sequence",
  "/library/shift",
];

// The plan a path needs: "pro_plus", "pro", or null for open pages.
export function requiredPlanFor(pathname) {
  const p = pathname.replace(/\/+$/, "") || "/";
  // Curriculum lesson players (unit pages are gated inside the Library).
  if (p.startsWith("/library/curriculum/") && p.includes("/lesson/")) return "pro_plus";
  if (p.startsWith("/teacher-guide/")) return "pro_plus";
  if (PRO_PREFIXES.some((x) => p === x.replace(/\/$/, "") || p.startsWith(x))) return "pro";
  return null;
}

// "A1 Kids, Unit 2, Lesson 4", "Grammar" and so on: the lesson the teacher tried to open, for the card on the locked screen.
const AREAS = { grammar: "Grammar", vocabulary: "Vocabulary", stress: "Word stress", writing: "Writing", listening: "Listening", forge: "Speaking: Forge", relay: "Speaking: Relay", ascend: "Speaking: Ascend", bridge: "Speaking: Bridge", derive: "Speaking: Derive", sequence: "Speaking: Sequence", shift: "Speaking: Shift" };
function lessonName(pathname) {
  const m = /\/curriculum\/(?:(teens|adults)\/)?([abc][12])\/unit\/(\w+)\/lesson\/(\w+)/i.exec(pathname);
  if (m) return `${m[2].toUpperCase()} ${m[1] ? m[1][0].toUpperCase() + m[1].slice(1) : "Kids"}, Unit ${m[3]}, Lesson ${m[4]}`;
  if (pathname.startsWith("/teacher-guide/")) return "Teacher guide";
  const area = /^\/library\/([a-z]+)/.exec(pathname)?.[1];
  return AREAS[area] ? `${AREAS[area]} lesson` : "Sentenco lesson";
}

const LOCK = (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B5381C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
);

export default function RouteAccessGate({ children }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, loading, plan, planInfo, planReady } = useAuth();
  const canSeeTeensAdults = useCanSeeTeensAdults();
  const canSeeStories = useCanSeeTeensAdultsStories();
  const [authMode, setAuthMode] = useState(null);
  const need = requiredPlanFor(pathname);
  const teensAdults = isTeensAdultsPath(pathname);
  // Kids stories are free for everyone; Teens and Adults stories need paid access and are hidden otherwise.
  const storyId = storyIdFromPath(pathname);
  const hiddenStory = !!storyId && bookAgeTrack(storyId) !== "Kids" && !canSeeStories;

  if (!need && !teensAdults && !storyId) return children;
  if (loading || !planReady) return <LoadingScreen page text="Checking your access…" />;
  // Teens and Adults pages are hidden, not just locked, for accounts without Pro+.
  if ((teensAdults && !canSeeTeensAdults) || hiddenStory) return <ErrorPage kind="notfound" />;
  if (!need) return children;
  if (RANK[plan] >= RANK[need]) return children;

  const tier = need === "pro_plus" ? "Pro+" : "Pro";
  const card = (
    <div className="ep-lesson">
      <span className="ep-lock">{LOCK}</span>
      <span className="ep-lesson-text"><small>The lesson you opened</small><b>{lessonName(pathname)}</b></span>
      <span className="ep-tier">{tier}</span>
    </div>
  );
  const free = <div className="ep-free"><i />7 days free · No card needed</div>;
  const plans = () => navigate("/library/subscription");
  const home = <button type="button" className="ep-soft-btn" onClick={() => navigate("/library")}>Back to Homeroom</button>;
  const locked = { pic: "/errors/locked.jpg", alt: "A padlock and a golden key", picSize: "min(220px, 22vh)", tight: true };

  if (!user) {
    return (
      <>
        <OpenAir {...locked} eyebrow="Members only" title="Sign in to open this lesson." body={`This lesson is part of Sentenco ${tier}. Make a free account and try every lesson for 7 days.`}>
          {card}{free}
          <div className="ep-btns">
            <button type="button" className="ep-main-btn" onClick={() => setAuthMode("signup")}>Sign up free</button>
            <button type="button" className="ep-soft-btn" onClick={() => setAuthMode("login")}>Log in</button>
          </div>
        </OpenAir>
        {authMode && <AuthForm mode={authMode} onClose={() => setAuthMode(null)} />}
      </>
    );
  }
  if (!planInfo.notSetUp && planInfo.trialAvailable) {
    return (
      <OpenAir {...locked} eyebrow={`Part of Sentenco ${tier}`} title={`This lesson is part of Sentenco ${tier}.`} body="Start your free trial to open it, and every other lesson, right away.">
        {card}{free}
        <div className="ep-btns"><button type="button" className="ep-main-btn" onClick={plans}>Start my free trial</button>{home}</div>
      </OpenAir>
    );
  }
  const title = need === "pro_plus" && plan === "pro" ? "This lesson is part of Pro+." : `This lesson is part of Sentenco ${tier}.`;
  return (
    <OpenAir {...locked} eyebrow={`Part of Sentenco ${tier}`} title={title} body="Your trial has ended, or your plan doesn't include this lesson.">
      {card}
      <div className="ep-btns"><button type="button" className="ep-main-btn" onClick={plans}>See plans</button>{home}</div>
      <p className="ep-small">Have an invite code? <button type="button" onClick={plans}>Redeem it here</button></p>
    </OpenAir>
  );
}
