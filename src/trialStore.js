import { supabase } from "./supabaseClient";

// Keeps the trial class PDFs in the teacher's account, so they are there on any computer.
// They go in the private "teacher-files" bucket (sql/create_teacher_files.sql), in the teacher's own folder under trial/.
// The title and the level are part of the file's name, so there is no table to keep in step with the files.
const BUCKET = "teacher-files";
const pack = (t) => {
  const bytes = new TextEncoder().encode(JSON.stringify([t.name.slice(0, 100), t.level, t.who || ""]));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const unpack = (file) => {
  const m = /^([\w-]+)\.([\w-]+)\.pdf$/.exec(file);
  if (!m) return null;
  try {
    const raw = atob(m[2].replace(/-/g, "+").replace(/_/g, "/"));
    const [name, level, who] = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
    return { id: m[1], name, level, who };
  } catch { return null; }
};

export function trialStore(userId) {
  const dir = `${userId}/trial`, files = () => supabase.storage.from(BUCKET);
  const path = (t) => `${dir}/${t.id}.${pack(t)}.pdf`;
  const get = (r) => { if (r.error) throw r.error; return r.data; };
  return {
    // Without a sign-in the list comes back empty instead of failing, which would look like every PDF was removed.
    async list() {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user?.id !== userId) throw new Error("not signed in");
      return get(await files().list(dir, { limit: 1000, sortBy: { column: "created_at", order: "asc" } })).map((f) => unpack(f.name)).filter(Boolean);
    },
    add: async (t, blob) => get(await files().upload(path(t), blob, { contentType: "application/pdf" })),
    open: async (t) => get(await files().download(path(t))),
    remove: async (t) => get(await files().remove([path(t)])),
  };
}
