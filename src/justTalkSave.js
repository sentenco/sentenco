import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { supabase } from "./supabaseClient";

// Saving for the Just Talk Boards (A1-A2, B1-B2, C1-C2). One saved board per (student, lesson) in just_talk_boards,
// plus a copy in this browser. Every save stamps `savedAt`; on opening, whichever copy is NEWER wins, so a failed or
// late online save can never bring back an older board. Saves a second after each change and right away when the
// window is hidden or closed (the field being typed in is committed first).

const lsGet = (k) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };
const newer = (a, b) => ((a?.savedAt || 0) >= (b?.savedAt || 0) ? a : b);
const clock = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export function useBoardSave({ enabled, student, docKey, doc, onLoad }) {
  const [status, setStatus] = useState({ state: "idle", msg: "" });
  const forKey = `${student}|${docKey}`;
  const lsKey = `jt-board|${forKey}`;
  const loadedFor = useRef(null);
  const docRef = useRef(doc);
  const onLoadRef = useRef(onLoad);
  // Keep the latest board and loader at hand for saves that run outside render (timers, closing the window).
  useLayoutEffect(() => { docRef.current = doc; onLoadRef.current = onLoad; });

  // Open: compare the online copy with this browser's copy and use the newer one.
  useEffect(() => {
    if (!enabled || !student || !docKey) return undefined;
    let alive = true;
    loadedFor.current = null;
    const local = lsGet(lsKey);
    supabase.from("just_talk_boards").select("data").eq("student", student).eq("lesson_key", docKey).maybeSingle().then(({ data, error }) => {
      if (!alive) return;
      if (error) console.warn("Just Talk board: could not open the online copy:", error.message);
      const server = error ? null : data?.data || null;
      const pick = server && local ? newer(local, server) : server || local;
      loadedFor.current = forKey;
      onLoadRef.current(pick);
      setStatus(pick ? { state: "saved", msg: "Opened saved board" } : { state: "idle", msg: "" });
    });
    return () => { alive = false; };
  }, [enabled, student, docKey, forKey, lsKey]);

  const writeLocal = useCallback(() => {
    if (loadedFor.current !== forKey) return null;
    const data = { ...docRef.current, savedAt: Date.now() };
    lsSet(lsKey, data);
    return data;
  }, [forKey, lsKey]);

  const save = useCallback(async () => {
    const data = writeLocal();
    if (!data) return;
    const { error } = await supabase.from("just_talk_boards").upsert({ student, lesson_key: docKey, data, updated_at: new Date().toISOString() }, { onConflict: "owner_id,student,lesson_key" });
    if (error) {
      console.warn("Just Talk board: online save failed:", error.message);
      setStatus({ state: "local", msg: `Saved in this browser only (online save failed: ${error.message})` });
      return;
    }
    setStatus({ state: "saved", msg: `Saved ${clock()}` });
  }, [writeLocal, student, docKey]);

  // Autosave a second after each change.
  useEffect(() => {
    if (loadedFor.current !== forKey) return undefined;
    const t = setTimeout(save, 1000);
    return () => clearTimeout(t);
  }, [doc, save, forKey]);

  // Hiding or closing the window: commit the field being typed in, then save right away.
  useEffect(() => {
    const flush = () => {
      const el = document.activeElement;
      if (el && el !== document.body && el.blur) { try { flushSync(() => el.blur()); } catch { el.blur(); } }
      save();
    };
    const onVis = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVis);
    return () => { window.removeEventListener("pagehide", flush); document.removeEventListener("visibilitychange", onVis); };
  }, [save]);

  return { status, save };
}
