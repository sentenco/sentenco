import { supabase } from "./supabaseClient";

// Just Talk Boards are never saved: each one opens fresh, from the beginning.
// The only thing kept is the C1-C2 impromptu speech score of a block's first lesson, so the checkpoint lesson can
// compare "Before" and "Now". It has its own row (key "c1/<lesson>/speech"); older full boards are left untouched
// and still read as a fallback for scores recorded before this change.

const speechKey = (lesson) => `c1/${lesson}/speech`;
const lsKey = (student, lesson) => `jt-speech|${student}|${lesson}`;
const lsGet = (k) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } };

export async function loadSpeechScore(student, lesson) {
  const local = lsGet(lsKey(student, lesson));
  const { data } = await supabase.from("just_talk_boards").select("lesson_key, data").eq("student", student).in("lesson_key", [speechKey(lesson), `c1/${lesson}`]);
  const row = (k) => data?.find((r) => r.lesson_key === k)?.data;
  return row(speechKey(lesson)) || local || row(`c1/${lesson}`) || {};
}

export async function saveSpeechScore(student, lesson, score) {
  try { localStorage.setItem(lsKey(student, lesson), JSON.stringify(score)); } catch { /* storage blocked */ }
  const { error } = await supabase.from("just_talk_boards").upsert({ student, lesson_key: speechKey(lesson), data: score, updated_at: new Date().toISOString() }, { onConflict: "owner_id,student,lesson_key" });
  if (error) console.warn("Just Talk: speech score not saved online:", error.message);
}
