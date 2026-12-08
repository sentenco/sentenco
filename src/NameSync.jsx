import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";
import { supabase } from "./supabaseClient";

// Makes sure every signed-in teacher has a visible name.
// 1. The name typed at sign-up is saved in the account; on first login it is
//    copied into profiles.display_name (where Homeroom, Convo and profiles read it).
// 2. Accounts with no name at all (made before the sign-up name field) are asked
//    once on the main library pages. "Later" hides it for this visit.
// Teachers can still change the name any time in Profile settings.

const LATER_KEY = "sentenco_name_prompt_later";

async function saveName(userId, name) {
  const { data: updated, error } = await supabase.from("profiles").update({ display_name: name }).eq("id", userId).select("id");
  if (error) return error;
  if (!updated || updated.length === 0) {
    const { error: insertError } = await supabase.from("profiles").insert({ id: userId, display_name: name });
    if (insertError) return insertError;
  }
  try { localStorage.setItem("sentenco_teacher_name", name); } catch { /* storage blocked */ }
  return null;
}

export default function NameSync() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [needsFor, setNeedsFor] = useState(null); // id of the signed-in account that has no name
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!user?.id) return undefined;
    let off = false;
    (async () => {
      const { data, error } = await supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle();
      if (off || error) return;
      if ((data?.display_name || "").trim()) return;
      const fromSignUp = (user.user_metadata?.display_name || user.user_metadata?.full_name || "").trim();
      if (fromSignUp) {
        await saveName(user.id, fromSignUp.slice(0, 60));
        return;
      }
      if (!off) setNeedsFor(user.id);
    })();
    return () => { off = true; };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Only ask on the main library pages, never inside lessons, games or boards.
  const onMainPage = pathname === "/" || pathname === "/library" || pathname === "/library/";
  let later = false;
  try { later = sessionStorage.getItem(LATER_KEY) === "1"; } catch { /* storage blocked */ }
  if (!user || needsFor !== user.id || !onMainPage || later) return null;

  const submit = async (e) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    setSaving(true);
    const error = await saveName(user.id, n.slice(0, 60));
    setSaving(false);
    if (error) { setErr("Couldn't save your name. Please try again."); return; }
    setNeedsFor(null);
  };
  const skip = () => {
    try { sessionStorage.setItem(LATER_KEY, "1"); } catch { /* storage blocked */ }
    setNeedsFor(null);
  };

  return (
    <div className="ns-overlay">
      <style>{CSS}</style>
      <form className="ns-card" onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="ns-title">
        <h2 id="ns-title">What's your name?</h2>
        <p>Other teachers will see it on your posts, comments and messages. You can change it later in your profile.</p>
        <input value={name} onChange={(e) => { setName(e.target.value); setErr(""); }} placeholder="Your name" autoComplete="name" maxLength={60} autoFocus required />
        {err && <span className="ns-err">{err}</span>}
        <div className="ns-actions">
          <button type="button" className="ns-later" onClick={skip}>Later</button>
          <button type="submit" className="ns-save" disabled={saving || !name.trim()}>{saving ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </div>
  );
}

const CSS = `
.ns-overlay { position: fixed; inset: 0; z-index: 400; background: rgba(27,42,74,0.35); display: flex; align-items: center; justify-content: center; padding: 16px; }
.ns-card { width: 400px; max-width: 100%; background: #fff; border-radius: 22px; padding: 24px; display: flex; flex-direction: column; gap: 12px; box-shadow: 0 24px 60px -12px rgba(27,42,74,0.35); font-family: inherit; color: #1B2A4A; }
.ns-card h2 { margin: 0; font-size: 22px; font-weight: 700; }
.ns-card p { margin: 0; font-size: 14px; line-height: 1.5; color: #5B6478; }
.ns-card input { border: 1.5px solid #E3E6EE; border-radius: 12px; padding: 12px 14px; font: inherit; font-size: 15px; color: #1B2A4A; }
.ns-card input:focus { outline: none; border-color: #F2583A; }
.ns-err { color: #C23B3B; font-size: 13px; font-weight: 600; }
.ns-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
.ns-actions button { border: 0; border-radius: 999px; padding: 11px 20px; font: inherit; font-weight: 700; font-size: 14px; cursor: pointer; }
.ns-later { background: #F1F3F8; color: #1B2A4A; }
.ns-save { background: #F2583A; color: #fff; }
.ns-save:disabled { opacity: 0.5; cursor: default; }
`;
