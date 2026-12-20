import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "./supabaseClient";
import { useAuth } from "./AuthContext";
import AuthForm from "./AuthForm";
import { teachingBadge } from "./ProfileSettings.jsx";
import { timeAgo } from "./slideDeckTypes";
import ConfirmDialog from "./ConfirmDialog";
import { CUSTOM_LESSONS, customLessonBySlug, openCustomLesson } from "./customLessonsRegistry";
import useCustomLessonAccess from "./useCustomLessonAccess";
import { getFollowingIds } from "./networkApi.js";
import { useBlocked, blockUser } from "./safetyApi.js";
import ReportDialog from "./ReportDialog.jsx";
import LoadingScreen from "./LoadingScreen.jsx";

const ADMIN_EMAIL = "caldrin1999@gmail.com";
const AVATAR_HUES = ["#FF6B4A", "#7C5CFC", "#16BFAE", "#E0A72E", "#FF8A4C"];

// "Day streak" = consecutive days with at least one post, counting back from
// today; if nobody has posted yet today, still counts back from yesterday
// so the streak doesn't zero out until the day is fully over.
function computeDayStreak(posts) {
  if (!posts.length) return 0;
  const days = new Set(posts.map((p) => new Date(p.created_at).toDateString()));
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  if (!days.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(cursor.toDateString())) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function avatarHue(email) {
  if (!email) return AVATAR_HUES[0];
  let hash = 0;
  for (let i = 0; i < email.length; i++) hash = (hash * 31 + email.charCodeAt(i)) >>> 0;
  return AVATAR_HUES[hash % AVATAR_HUES.length];
}

function displayName(name, email) {
  if (name && name.trim()) return name.trim();
  if (!email) return "Teacher";
  const raw = email.split("@")[0].replace(/[._-]+/g, " ").trim();
  return raw.replace(/\b\w/g, (c) => c.toUpperCase());
}

function initials(name, email) {
  const full = displayName(name, email);
  const parts = full.split(" ").filter(Boolean);
  return (parts[0]?.[0] || "T") + (parts[1]?.[0] || "");
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 4.5h11" />
      <path d="M5.5 4.5V3a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.5" />
      <path d="M6 7.5v4M10 7.5v4" />
      <path d="M3.5 4.5 4.1 13a1 1 0 0 0 1 .9h5.8a1 1 0 0 0 1-.9l0.6-8.5" />
    </svg>
  );
}

function BookmarkIcon({ filled }) {
  return (
    <svg viewBox="0 0 16 16" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 2.5h9v11.2L8 10.6l-4.5 3.1V2.5Z" />
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <circle cx="3" cy="8" r="1.4" /><circle cx="8" cy="8" r="1.4" /><circle cx="13" cy="8" r="1.4" />
    </svg>
  );
}

// The "..." menu on a post or comment: Message, Report, Block for other teachers' content, Delete for your own.
function MoreMenu({ items, label, small }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  if (!items.length) return null;
  return (
    <div className="cm-more" ref={ref}>
      <button type="button" className={`cm-icon-btn${small ? " cm-icon-btn--xs" : ""}`} aria-label={label} aria-expanded={open} aria-haspopup="menu" title="More" onClick={() => setOpen((o) => !o)}>
        <MoreIcon />
      </button>
      {open && (
        <div className="cm-more-menu" role="menu">
          {items.map((it) => (
            <button type="button" role="menuitem" key={it.label} className={it.danger ? "is-danger" : ""} onClick={() => { setOpen(false); it.onClick(); }}>{it.label}</button>
          ))}
        </div>
      )}
    </div>
  );
}

function MessageIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 3.8A1.5 1.5 0 0 1 3.5 2.3h9A1.5 1.5 0 0 1 14 3.8v5.2a1.5 1.5 0 0 1-1.5 1.5H6.5l-2.8 2.4V10.5h-0.2A1.5 1.5 0 0 1 2 9V3.8Z" />
    </svg>
  );
}

function HeartIcon({ filled }) {
  return (
    <svg viewBox="0 0 20 20" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 17.2s-6.6-4.1-8.6-8.1C.3 6.4 1.7 3.4 4.6 2.7c1.8-.4 3.6.4 4.6 2 .9-1.6 2.8-2.4 4.6-2 2.9.7 4.3 3.7 3.2 6.4-2 4-8.6 8.1-8.6 8.1Z" />
    </svg>
  );
}

function CommentIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 9.8c0-3.9 3.4-7 7.5-7s7.5 3.1 7.5 7-3.4 7-7.5 7c-.9 0-1.7-.1-2.5-.4L3.3 17l1-3.2c-1.1-1.1-1.8-2.5-1.8-4Z" />
    </svg>
  );
}

function PeopleIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="7.3" cy="6.8" r="3" />
      <path d="M1.8 17c0-3.1 2.4-5.2 5.5-5.2s5.5 2.1 5.5 5.2" />
      <path d="M13 12.2c2.4.3 4.2 2.2 4.2 4.8" />
      <circle cx="14.2" cy="7.3" r="2.1" />
    </svg>
  );
}

function BulbIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 2.3a5.4 5.4 0 0 0-3 9.9c.6.4 1 1.2 1 1.9v.4h4v-.4c0-.7.4-1.5 1-1.9a5.4 5.4 0 0 0-3-9.9Z" />
      <path d="M8 17.7h4M8.7 15.2h2.6" />
    </svg>
  );
}

function FlameIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 2.2s3.3 3.5 3.3 6.8c0 1-.3 1.8-.8 2.5.9-.4 1.7-1.2 2-2.2.9 1.4 1.4 3 1.4 4.3a5.9 5.9 0 0 1-11.8 0c0-2.2 1-4.1 2.3-5.7-.1.6-.1 1.3.1 1.9.4-3.9 2-6.9 3.5-7.6Z" />
    </svg>
  );
}

function QuestionIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7.4 7.3a2.6 2.6 0 1 1 3.9 2.3c-.8.5-1.3 1-1.3 1.9v.3" />
      <circle cx="10" cy="14.8" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8.3 11.7a3 3 0 0 0 4.2 0l2.2-2.2a3 3 0 0 0-4.2-4.2l-1 1" />
      <path d="M11.7 8.3a3 3 0 0 0-4.2 0L5.3 10.5a3 3 0 0 0 4.2 4.2l1-1" />
    </svg>
  );
}

function ImageIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.3" y="3.5" width="15.4" height="13" rx="2" />
      <circle cx="7" cy="8" r="1.3" />
      <path d="M3 14.5l4.3-4.3 3 3 2-2 4.7 4.7" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5.3 2.5h6l3.4 3.4v11.1a1 1 0 0 1-1 1H5.3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1Z" />
      <path d="M11.3 2.5v3.4h3.4" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

const POST_PLACEHOLDERS = {
  tip: "What worked for you this week?",
  question: "What do you want to ask the teachers?",
  resource: "What are you sharing, and who is it for?",
  none: "Share a tip, ask a question, or add a resource…",
};

const POST_TYPES = [
  { key: "tip", label: "Tip", Icon: BulbIcon },
  { key: "question", label: "Question", Icon: QuestionIcon },
  { key: "resource", label: "Resource", Icon: LinkIcon },
];

function postTypeMeta(key) {
  return POST_TYPES.find((t) => t.key === key) || null;
}

function Avatar({ name, email, size, src, ring }) {
  const circle = (
    <div className={`cm-avatar${size ? ` cm-avatar--${size}` : ""}${src ? " cm-avatar--photo" : ""}`} style={{ background: src ? "transparent" : avatarHue(email) }}>
      {src ? <img src={src} alt="" /> : initials(name, email)}
    </div>
  );
  // Holiday: a peppermint-swirl ring around the photo.
  return ring ? <span className="hol-pep">{circle}</span> : circle;
}

// Bold: Cmd/Ctrl+B wraps the selection in **...** (or unwraps it); posts and comments show it in bold.
function boldShortcut(e, setValue) {
  if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "b") return false;
  e.preventDefault();
  const el = e.currentTarget;
  const v = el.value;
  const a = el.selectionStart ?? v.length;
  const b = el.selectionEnd ?? v.length;
  const wrapped = v.slice(a - 2, a) === "**" && v.slice(b, b + 2) === "**";
  const next = wrapped ? v.slice(0, a - 2) + v.slice(a, b) + v.slice(b + 2) : v.slice(0, a) + "**" + v.slice(a, b) + "**" + v.slice(b);
  if (el.maxLength > 0 && next.length > el.maxLength) return true;
  setValue(next);
  const shift = wrapped ? -2 : 2;
  requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + shift, b + shift); });
  return true;
}

function RichText({ text }) {
  const parts = String(text || "").split(/(\*\*[^*\n]+?\*\*)/g);
  return parts.map((part, i) => (/^\*\*[^*\n]+?\*\*$/.test(part) ? <strong key={i}>{part.slice(2, -2)}</strong> : part));
}

// Sentenco's own avatar, for official posts.
function BrandAvatar({ size, ring }) {
  const circle = (
    <div className={`cm-avatar cm-avatar--brand${size ? ` cm-avatar--${size}` : ""}`}>
      <img src="/logo-sentenco.png" alt="" />
    </div>
  );
  return ring ? <span className="hol-pep">{circle}</span> : circle;
}

// Self-contained Community feed (banner, stats, composer, posts) -- shared by
// the dedicated /library/community page and the Today page, which now
// embeds this directly in place of the old greeting hero.
export default function CommunityFeed({ holiday = false, afterStats, focusPostId, onActivity, onStats, authorId, hideComposer, typeFilter, savedOnly, pinnedPostId, onPin, onSavedChange } = {}) {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL;
  const [storedName] = useState(() => localStorage.getItem("sentenco_teacher_name") || "");

  const [profile, setProfile] = useState(null);
  // The name shown for a teacher is always their current profile name, not whatever name was saved when they posted.
  const myName = (profile?.display_name || "").trim() || storedName;
  const [nameById, setNameById] = useState({});
  const [avatarById, setAvatarById] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [scope, setScope] = useState("universal");
  const { hidden: hiddenIds, refresh: refreshBlocked } = useBlocked();
  const [reportTarget, setReportTarget] = useState(null); // { type, id, userId, name }
  const [blockTarget, setBlockTarget] = useState(null);   // { userId, name }
  const [savedIds, setSavedIds] = useState(null);           // Set of saved post ids; null until the saved-posts table exists
  const [editing, setEditing] = useState(null);             // { id, text }
  const [editError, setEditError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [followingIds, setFollowingIds] = useState(null); // null until the follow tables exist

  const [authMode, setAuthMode] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [draft, setDraft] = useState("");
  const [postType, setPostType] = useState(null);
  const [posting, setPosting] = useState(false);
  // Owner only: post as Sentenco (an official post). It stays under the owner's account, so notifications still go to them.
  const [asBrand, setAsBrand] = useState(false);
  const [pinNote, setPinNote] = useState(null);
  const [uploadedImage, setUploadedImage] = useState(null);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [lessonMenuOpen, setLessonMenuOpen] = useState(false);
  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);

  // "Share" on a custom lesson sends the teacher here (?shareLesson=slug): the lesson is attached
  // to the composer, they write their post, and it is shared when they press Post.
  const [searchParams, setSearchParams] = useSearchParams();
  const lessonAccess = useCustomLessonAccess(!!user);
  const [attachedLesson, setAttachedLesson] = useState(null);
  const [shareNote, setShareNote] = useState(null);
  const composerRef = useRef(null);
  const shareParam = searchParams.get("shareLesson");

  useEffect(() => {
    if (!shareParam || !user || !lessonAccess.ready) return;
    const owned = lessonAccess.access.get(shareParam)?.relation === "mine";
    if (owned && customLessonBySlug(shareParam)) {
      setAttachedLesson(shareParam);
      setTimeout(() => {
        composerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        composerRef.current?.querySelector("textarea")?.focus();
      }, 150);
    }
    const next = new URLSearchParams(searchParams);
    next.delete("shareLesson");
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shareParam, user, lessonAccess.ready]);

  const ownedLessons = CUSTOM_LESSONS.filter((l) => lessonAccess.access.get(l.slug)?.relation === "mine");

  function openComposer(type) {
    setPostType(type);
    setComposerOpen(true);
    setTimeout(() => composerRef.current?.querySelector("textarea")?.focus(), 60);
  }

  function closeComposer() {
    setComposerOpen(false);
    setLessonMenuOpen(false);
    setAttachedLesson(null);
    setDraft("");
    setPostType(null);
    setUploadedImage(null);
    setUploadedFile(null);
    setUploadError(null);
    setAsBrand(false);
  }

  useEffect(() => {
    if (!lessonMenuOpen) return undefined;
    function onDown(e) {
      if (e.target.closest(".cm-lesson-wrap")) return;
      setLessonMenuOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [lessonMenuOpen]);

  const [expanded, setExpanded] = useState(new Set());
  const [commentsByPost, setCommentsByPost] = useState({});
  const [commentCounts, setCommentCounts] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [commentErrors, setCommentErrors] = useState({});
  // Replies to comments: { postId, parentId, toId, toName } while the reply box is open.
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [replySending, setReplySending] = useState(false);
  // Turns false if the reply columns are missing (sql/add_comment_replies.sql not run yet).
  const [repliesSupported, setRepliesSupported] = useState(true);

  const [likeCounts, setLikeCounts] = useState({});
  const [likedByMe, setLikedByMe] = useState(new Set());

  const realPosts = posts.filter((p) => p.author_id);
  const [totalTeachers, setTotalTeachers] = useState(null);
  const tipsShared = posts.filter((p) => p.post_type === "tip").length;
  const dayStreak = computeDayStreak(realPosts);

  useEffect(() => {
    onStats?.({
      tipsShared, dayStreak, totalTeachers, postCount: posts.length,
      counts: {
        all: posts.length,
        tip: posts.filter((p) => p.post_type === "tip").length,
        question: posts.filter((p) => p.post_type === "question").length,
        resource: posts.filter((p) => p.post_type === "resource").length,
        lesson: posts.filter((p) => !!p.lesson_slug).length,
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tipsShared, dayStreak, totalTeachers, posts.length]);

  // Real total signup count, independent of login state -- unlike posts,
  // likes, and comments below, this must be visible to logged-out
  // visitors too, so it doesn't gate on `user`. See get_teacher_count()
  // (sql/add_teacher_count_rpc.sql), a SECURITY DEFINER RPC that returns
  // just the count without exposing any profile row data.
  // Only the site owner sees the total; nobody else is shown how many accounts exist.
  useEffect(() => {
    if (!isAdmin) return undefined;
    let cancelled = false;
    supabase.rpc("get_teacher_count").then(({ data, error }) => {
      if (!cancelled && !error) setTotalTeachers(data);
    });
    return () => { cancelled = true; };
  }, [isAdmin]);

  useEffect(() => {
    if (!user || authorId) { setFollowingIds(null); return; }
    let cancelled = false;
    getFollowingIds(user.id).then((ids) => { if (!cancelled) setFollowingIds(ids); });
    return () => { cancelled = true; };
  }, [user?.id, authorId]);

  useEffect(() => {
    const ids = new Set();
    posts.forEach((p) => p.author_id && ids.add(p.author_id));
    Object.values(commentsByPost).forEach((list) => (list || []).forEach((c) => c.author_id && ids.add(c.author_id)));
    const missing = [...ids].filter((id) => !(id in nameById));
    if (!missing.length) return undefined;
    let off = false;
    supabase.from("profiles").select("id, display_name, avatar_url").in("id", missing).then(({ data }) => {
      if (off || !data) return;
      setNameById((prev) => {
        const next = { ...prev };
        missing.forEach((id) => { next[id] = ""; });
        data.forEach((r) => { next[r.id] = (r.display_name || "").trim(); });
        return next;
      });
      setAvatarById((prev) => {
        const next = { ...prev };
        data.forEach((r) => { if (r.avatar_url) next[r.id] = r.avatar_url; });
        return next;
      });
    });
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posts, commentsByPost]);
  const nameFor = (id, stored) => (id && nameById[id]) || stored;
  const photoFor = (id) => (id && avatarById[id]) || null;

  async function loadPosts() {
    setLoadingPosts(true);
    const baseCols = "id, author_id, author_email, author_name, content, post_type, prompt_date, company_id, author_years_teaching, author_is_mentor, image_url, file_url, file_name, created_at";
    // Saved list: only the posts I saved, from any teacher.
    let savedList = null;
    if (savedOnly) {
      const { data: sv, error: svError } = await supabase.from("saved_posts").select("post_id").eq("user_id", user.id);
      savedList = svError ? [] : (sv || []).map((r) => r.post_id);
      if (!savedList.length) { setPosts([]); setLoadingPosts(false); return []; }
    }
    const runQuery = (cols) => {
      let q = supabase.from("community_posts").select(cols).order("created_at", { ascending: false });
      if (savedList) return q.in("id", savedList);
      if (authorId) {
        // A teacher's profile page: all of their posts the viewer can see (universal, plus the viewer's own company feed).
        q = q.eq("author_id", authorId);
        return profile?.company_id ? q.or(`company_id.is.null,company_id.eq.${profile.company_id}`) : q.is("company_id", null);
      }
      q = scope === "company" && profile?.company_id ? q.eq("company_id", profile.company_id) : q.is("company_id", null);
      return q;
    };
    // lesson_slug and edited_at exist once their SQL has been run; fall back step by step until then.
    let { data, error } = await runQuery(`${baseCols}, lesson_slug, edited_at, as_brand, feed_pinned`);
    if (error) ({ data, error } = await runQuery(`${baseCols}, lesson_slug, edited_at, as_brand`));
    if (error) ({ data, error } = await runQuery(`${baseCols}, lesson_slug, edited_at`));
    if (error) ({ data, error } = await runQuery(`${baseCols}, lesson_slug`));
    if (error) ({ data, error } = await runQuery(baseCols));
    const rows = error ? [] : data || [];
    setPosts(rows);
    setLoadingPosts(false);
    return rows;
  }

  // Saved posts (bookmarks), private to me.
  useEffect(() => {
    if (!user) { setSavedIds(null); return undefined; }
    let off = false;
    supabase.from("saved_posts").select("post_id").eq("user_id", user.id).then(({ data, error }) => {
      if (off) return;
      setSavedIds(error ? null : new Set((data || []).map((r) => r.post_id)));
    });
    return () => { off = true; };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function toggleSave(postId) {
    if (!user || !savedIds) return;
    const wasSaved = savedIds.has(postId);
    setSavedIds((prev) => { const next = new Set(prev); if (wasSaved) next.delete(postId); else next.add(postId); return next; });
    const { error: saveError } = wasSaved
      ? await supabase.from("saved_posts").delete().eq("user_id", user.id).eq("post_id", postId)
      : await supabase.from("saved_posts").insert({ user_id: user.id, post_id: postId });
    if (saveError) {
      setSavedIds((prev) => { const next = new Set(prev); if (wasSaved) next.add(postId); else next.delete(postId); return next; });
      return;
    }
    onSavedChange?.(wasSaved ? -1 : 1);
    if (savedOnly && wasSaved) setPosts((prev) => prev.filter((p) => p.id !== postId));
  }

  // Edit my own post (text only).
  async function saveEdit() {
    if (!editing || savingEdit) return;
    const text = editing.text.trim();
    if (!text) { setEditError("A post can't be empty."); return; }
    if (text.length > 2000) { setEditError("That's over 2000 characters."); return; }
    setSavingEdit(true);
    setEditError("");
    const when = new Date().toISOString();
    let { error: upError } = await supabase.from("community_posts").update({ content: text, edited_at: when }).eq("id", editing.id);
    let editedAt = when;
    if (upError) {
      ({ error: upError } = await supabase.from("community_posts").update({ content: text }).eq("id", editing.id));
      editedAt = null;
    }
    setSavingEdit(false);
    if (upError) { setEditError("That did not save. Please try again."); return; }
    setPosts((prev) => prev.map((p) => (p.id === editing.id ? { ...p, content: text, edited_at: editedAt || p.edited_at } : p)));
    setEditing(null);
  }

  async function loadCommentCounts() {
    const { data } = await supabase.from("community_comments").select("post_id");
    const counts = {};
    (data || []).forEach((c) => { counts[c.post_id] = (counts[c.post_id] || 0) + 1; });
    setCommentCounts(counts);
  }

  async function loadLikes() {
    const { data } = await supabase.from("community_likes").select("post_id, user_id");
    const counts = {};
    const mine = new Set();
    (data || []).forEach((l) => {
      counts[l.post_id] = (counts[l.post_id] || 0) + 1;
      if (l.user_id === user?.id) mine.add(l.post_id);
    });
    setLikeCounts(counts);
    setLikedByMe(mine);
  }

  useEffect(() => {
    if (!user) { setPosts([]); setLoadingPosts(false); setProfile(null); setScope("universal"); return; }
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("display_name, avatar_url, company_id, years_teaching, is_mentor, companies(name)")
        .eq("id", user.id)
        .maybeSingle();
      setProfile(data || null);
    })();
    loadCommentCounts();
    loadLikes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (!user) return;
    loadPosts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, scope, profile, authorId, savedOnly]);

  useEffect(() => {
    if (!focusPostId || !posts.some((p) => p.id === focusPostId)) return;
    setExpanded((prev) => (prev.has(focusPostId) ? prev : new Set(prev).add(focusPostId)));
    if (!commentsByPost[focusPostId]) loadComments(focusPostId);
    const el = document.getElementById(`cm-post-${focusPostId}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusPostId, posts]);

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;
    setUploadError(null);
    setUploadingImage(true);
    const path = `${user.id}/${crypto.randomUUID()}-${file.name}`;
    const { error } = await supabase.storage.from("community-uploads").upload(path, file);
    setUploadingImage(false);
    if (error) { setUploadError(error.message || "Image upload failed."); return; }
    const { data: pub } = supabase.storage.from("community-uploads").getPublicUrl(path);
    setUploadedImage({ url: pub.publicUrl });
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;
    setUploadError(null);
    setUploadingFile(true);
    const path = `${user.id}/${crypto.randomUUID()}-${file.name}`;
    const { error } = await supabase.storage.from("community-uploads").upload(path, file);
    setUploadingFile(false);
    if (error) { setUploadError(error.message || "File upload failed."); return; }
    const { data: pub } = supabase.storage.from("community-uploads").getPublicUrl(path);
    setUploadedFile({ url: pub.publicUrl, name: file.name });
  }

  async function submitPost() {
    const content = draft.trim();
    if (!content || !user || posting) return;
    setPosting(true);
    const { data, error } = await supabase
      .from("community_posts")
      .insert({
        author_id: user.id,
        author_email: user.email,
        author_name: myName.trim() || null,
        content,
        post_type: postType,
        company_id: scope === "company" ? profile?.company_id || null : null,
        author_years_teaching: profile?.years_teaching ?? null,
        author_is_mentor: !!profile?.is_mentor,
        image_url: uploadedImage?.url || null,
        file_url: uploadedFile?.url || null,
        file_name: uploadedFile?.name || null,
        ...(attachedLesson ? { lesson_slug: attachedLesson } : {}),
        ...(isAdmin && asBrand ? { as_brand: true } : {}),
        status: "approved",
      })
      .select()
      .single();
    setPosting(false);
    if (error && isAdmin && asBrand) setUploadError("Sentenco posts need sql/brand_posts.sql run in Supabase first.");
    if (!error && data) {
      if (attachedLesson) {
        const { error: shareError } = await supabase.rpc("share_custom_lesson", { p_slug: attachedLesson, p_post: data.id });
        if (shareError) setShareNote("Your post is up, but the lesson couldn't be shared. Try Share again from Custom Lessons.");
        else setShareNote("Posted. Teachers who can see this post can now open your lesson.");
        setTimeout(() => setShareNote(null), 7000);
      }
      closeComposer();
      setPosts((prev) => [data, ...prev]);
      onActivity?.("post");
    }
  }

  async function deletePost(id) {
    const { error } = await supabase.from("community_posts").delete().eq("id", id);
    if (!error) setPosts((prev) => prev.filter((p) => p.id !== id));
  }

  async function toggleLike(postId) {
    if (!user) return;
    const alreadyLiked = likedByMe.has(postId);
    setLikedByMe((prev) => {
      const next = new Set(prev);
      alreadyLiked ? next.delete(postId) : next.add(postId);
      return next;
    });
    setLikeCounts((prev) => ({ ...prev, [postId]: (prev[postId] || 0) + (alreadyLiked ? -1 : 1) }));
    if (alreadyLiked) {
      await supabase.from("community_likes").delete().eq("post_id", postId).eq("user_id", user.id);
    } else {
      await supabase.from("community_likes").insert({ post_id: postId, user_id: user.id });
      onActivity?.("like");
    }
  }

  async function loadComments(postId) {
    const baseCols = "id, post_id, author_id, author_email, author_name, author_years_teaching, author_is_mentor, content, created_at";
    const query = (cols) => supabase
      .from("community_comments")
      .select(cols)
      .eq("post_id", postId)
      .order("created_at", { ascending: true });
    let { data, error } = await query(repliesSupported ? `${baseCols}, parent_id, reply_to_author_id, reply_to_name` : baseCols);
    if (error && repliesSupported && /parent_id|reply_to/.test(error.message || "")) {
      setRepliesSupported(false);
      ({ data, error } = await query(baseCols));
    }
    if (error) console.error("loadComments failed:", error);
    setCommentsByPost((prev) => ({ ...prev, [postId]: error ? [] : data || [] }));
    setCommentErrors((prev) => ({ ...prev, [postId]: error ? error.message : null }));
  }

  function toggleExpand(postId) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(postId)) {
        next.delete(postId);
      } else {
        next.add(postId);
        if (!commentsByPost[postId]) loadComments(postId);
      }
      return next;
    });
  }

  async function notifyOnComment(postId, newComment) {
    const post = posts.find((p) => p.id === postId);
    if (!post) return;
    const actorName = displayName(newComment.author_name, newComment.author_email);
    const recipients = new Map();
    // The person being replied to hears first, as "replied to your comment".
    if (newComment.reply_to_author_id && newComment.reply_to_author_id !== user.id) {
      recipients.set(newComment.reply_to_author_id, "comment_reply");
    }
    if (post.author_id && post.author_id !== user.id && !recipients.has(post.author_id)) {
      recipients.set(post.author_id, "post_reply");
    }
    // A reply only pings the people in that thread; a new comment pings everyone who commented.
    const all = commentsByPost[postId] || [];
    const pool = newComment.parent_id
      ? all.filter((c) => c.id === newComment.parent_id || c.parent_id === newComment.parent_id)
      : all;
    pool.forEach((c) => {
      if (c.author_id && c.author_id !== user.id && !recipients.has(c.author_id)) {
        recipients.set(c.author_id, "comment_reply");
      }
    });
    if (!recipients.size) return;
    const rows = [...recipients.entries()].map(([recipient_id, type]) => ({
      recipient_id,
      actor_id: user.id,
      actor_name: actorName,
      type,
      post_id: postId,
      comment_id: newComment.id,
    }));
    const { error } = await supabase.from("notifications").insert(rows);
    if (error) console.error("notifyOnComment failed:", error);
  }

  async function submitComment(postId) {
    const content = (commentDrafts[postId] || "").trim();
    if (!content || !user) return;
    setCommentErrors((prev) => ({ ...prev, [postId]: null }));
    const { data, error } = await supabase
      .from("community_comments")
      .insert({
        post_id: postId,
        author_id: user.id,
        author_email: user.email,
        author_name: myName.trim() || null,
        author_years_teaching: profile?.years_teaching ?? null,
        author_is_mentor: !!profile?.is_mentor,
        content,
        status: "approved",
      })
      .select()
      .single();
    if (!error && data) {
      setCommentsByPost((prev) => ({ ...prev, [postId]: [...(prev[postId] || []), data] }));
      setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
      setCommentCounts((prev) => ({ ...prev, [postId]: (prev[postId] || 0) + 1 }));
      notifyOnComment(postId, data);
      onActivity?.("comment");
    } else if (error) {
      console.error("submitComment failed:", error);
      setCommentErrors((prev) => ({ ...prev, [postId]: error.message }));
    }
  }

  function startReply(postId, comment) {
    if (!user) { setAuthMode("login"); return; }
    setReplyingTo({
      postId,
      parentId: comment.parent_id || comment.id,
      toId: comment.author_id || null,
      toName: displayName(nameFor(comment.author_id, comment.author_name), comment.author_email),
    });
    setReplyDraft("");
  }

  async function submitReply() {
    const target = replyingTo;
    const content = replyDraft.trim();
    if (!target || !content || !user || replySending) return;
    setReplySending(true);
    setCommentErrors((prev) => ({ ...prev, [target.postId]: null }));
    const { data, error } = await supabase
      .from("community_comments")
      .insert({
        post_id: target.postId,
        parent_id: target.parentId,
        reply_to_author_id: target.toId,
        reply_to_name: target.toName,
        author_id: user.id,
        author_email: user.email,
        author_name: myName.trim() || null,
        author_years_teaching: profile?.years_teaching ?? null,
        author_is_mentor: !!profile?.is_mentor,
        content,
        status: "approved",
      })
      .select()
      .single();
    setReplySending(false);
    if (!error && data) {
      setCommentsByPost((prev) => ({ ...prev, [target.postId]: [...(prev[target.postId] || []), data] }));
      setCommentCounts((prev) => ({ ...prev, [target.postId]: (prev[target.postId] || 0) + 1 }));
      setReplyingTo(null);
      setReplyDraft("");
      notifyOnComment(target.postId, data);
      onActivity?.("comment");
    } else if (error) {
      console.error("submitReply failed:", error);
      setCommentErrors((prev) => ({ ...prev, [target.postId]: "That reply did not send. Please try again." }));
    }
  }

  async function deleteComment(id, postId) {
    const { error } = await supabase.from("community_comments").delete().eq("id", id);
    if (!error) {
      // Deleting a comment also deletes its replies (on delete cascade).
      const gone = (commentsByPost[postId] || []).filter((c) => c.id === id || c.parent_id === id).length || 1;
      setCommentsByPost((prev) => ({ ...prev, [postId]: (prev[postId] || []).filter((c) => c.id !== id && c.parent_id !== id) }));
      setCommentCounts((prev) => ({ ...prev, [postId]: Math.max(0, (prev[postId] || gone) - gone) }));
      if (replyingTo?.parentId === id) setReplyingTo(null);
    }
  }

  const typedPosts = !typeFilter || typeFilter === "all"
    ? posts
    : posts.filter((p) => (typeFilter === "lesson" ? !!p.lesson_slug : p.post_type === typeFilter));
  // Sentenco posts belong to Sentenco, not to the owner's own profile page.
  const brandSorted = authorId ? typedPosts.filter((p) => !p.as_brand) : typedPosts;
  const unhiddenPosts = hiddenIds.length ? brandSorted.filter((p) => !hiddenIds.includes(p.author_id)) : brandSorted;
  // On a profile, the pinned post goes first.
  const feedPinned = !authorId && !savedOnly;
  const shownPosts = authorId && pinnedPostId && unhiddenPosts.some((p) => p.id === pinnedPostId)
    ? [unhiddenPosts.find((p) => p.id === pinnedPostId), ...unhiddenPosts.filter((p) => p.id !== pinnedPostId)]
    : feedPinned
      ? [...unhiddenPosts.filter((p) => p.feed_pinned), ...unhiddenPosts.filter((p) => !p.feed_pinned)]
      : unhiddenPosts;

  // Owner only: keep one of their posts at the top of Homeroom for everyone.
  async function toggleFeedPin(post) {
    const next = !post.feed_pinned;
    const { error: pinError } = await supabase.from("community_posts").update({ feed_pinned: next }).eq("id", post.id);
    if (pinError) { setPinNote("Pinning needs sql/brand_posts.sql run in Supabase first."); return; }
    setPinNote(null);
    setPosts((prev) => prev.map((x) => (x.id === post.id ? { ...x, feed_pinned: next } : x)));
  }

  return (
    <div className={`cmf-shell${holiday ? " cm-holiday" : ""}`}>
      <style>{CSS}</style>
      {profile?.company_id && !authorId && (
        <div className="cm-scope-switch">
          <button
            type="button"
            className={`cm-scope-pill${scope === "universal" ? " is-active" : ""}`}
            onClick={() => setScope("universal")}
          >
            Universal
          </button>
          <button
            type="button"
            className={`cm-scope-pill${scope === "company" ? " is-active" : ""}`}
            onClick={() => setScope("company")}
          >
            {profile.companies?.name || "My Company"}
          </button>
        </div>
      )}

      {afterStats}

      {authLoading || hideComposer ? null : !user ? (
        <div className="cm-signin-card">
          <p>Sign in to post and comment.</p>
          <button type="button" className="cm-btn" onClick={() => setAuthMode("login")}>Log in</button>
        </div>
      ) : (
        <>
          <input ref={imageInputRef} type="file" accept="image/*" hidden onChange={handleImageUpload} disabled={uploadingImage} />
          <input ref={fileInputRef} type="file" hidden onChange={handleFileUpload} disabled={uploadingFile} />
          {!(composerOpen || draft || attachedLesson || uploadedImage || uploadedFile) ? (
            <div className="cm-composer cm-composer--closed" ref={composerRef}>
              <div className="cm-cl-top">
                <Avatar name={myName} email={user.email} src={profile?.avatar_url || null} ring={holiday} />
                <button type="button" className="cm-cl-fake" onClick={() => openComposer(null)}>
                  What's on your mind{holiday ? " this holiday season" : ""}{myName ? `, ${myName}` : ""}?
                </button>
              </div>
              <div className="cm-cl-actions">
                <button type="button" className="cm-cl-act cm-cl-act--tip" onClick={() => openComposer("tip")}><BulbIcon /><span>Tip</span></button>
                <button type="button" className="cm-cl-act cm-cl-act--question" onClick={() => openComposer("question")}><QuestionIcon /><span>Question</span></button>
                <button type="button" className="cm-cl-act cm-cl-act--resource" onClick={() => openComposer("resource")}><LinkIcon /><span>Resource</span></button>
                <button type="button" className="cm-cl-act cm-cl-act--photo" onClick={() => { openComposer(postType); setTimeout(() => imageInputRef.current?.click(), 50); }}><ImageIcon /><span>Photo</span></button>
                {ownedLessons.length > 0 && (
                  <button type="button" className="cm-cl-act cm-cl-act--lesson" onClick={() => { openComposer("resource"); setLessonMenuOpen(true); }}><FileIcon /><span>Lesson</span></button>
                )}
              </div>
            </div>
          ) : (
            <div className="cm-composer cm-composer--open" ref={composerRef}>
              <div className="cm-co-head">
                {asBrand ? <BrandAvatar ring={holiday} /> : <Avatar name={myName} email={user.email} src={profile?.avatar_url || null} ring={holiday} />}
                <h3 className="cm-co-title">
                  {(asBrand || myName) && <span className="cm-co-as">Posting as</span>}
                  {asBrand ? "Sentenco" : (myName || "Create a post")}
                </h3>
                {isAdmin && (
                  <div className="cm-as" role="group" aria-label="Post as">
                    <button type="button" className={`cm-as-pill${!asBrand ? " is-active" : ""}`} aria-pressed={!asBrand} onClick={() => setAsBrand(false)}>Me</button>
                    <button type="button" className={`cm-as-pill${asBrand ? " is-active" : ""}`} aria-pressed={asBrand} onClick={() => setAsBrand(true)}><img src="/logo-sentenco.png" alt="" />Sentenco</button>
                  </div>
                )}
                <button type="button" className="cm-co-close" onClick={closeComposer} aria-label="Close"><CloseIcon /></button>
              </div>
              <div className="cm-type-picker">
                {POST_TYPES.map(({ key, label, Icon }) => (
                  <button
                    key={key}
                    type="button"
                    className={`cm-type-pill cm-type-pill--${key}${postType === key ? " is-active" : ""}`}
                    onClick={() => setPostType(postType === key ? null : key)}
                  >
                    <Icon />
                    {label}
                  </button>
                ))}
              </div>

              <textarea
                className="cm-composer-input"
                placeholder={POST_PLACEHOLDERS[postType || "none"]}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => boldShortcut(e, setDraft)}
                rows={4}
                maxLength={2000}
              />

              <div className="cm-composer-foot">
                {attachedLesson && customLessonBySlug(attachedLesson) && (
                  <div className="cm-attach-file-chip" style={{ background: "#E9ECF3" }}>
                    <FileIcon />
                    <span>Custom lesson: {customLessonBySlug(attachedLesson).title}</span>
                    <button type="button" className="cm-attach-remove" title="Remove lesson" onClick={() => setAttachedLesson(null)}>
                      <CloseIcon />
                    </button>
                  </div>
                )}
                {uploadedImage && (
                  <div className="cm-attach-preview">
                    <img src={uploadedImage.url} alt="" />
                    <button type="button" className="cm-attach-remove" title="Remove image" onClick={() => setUploadedImage(null)}>
                      <CloseIcon />
                    </button>
                  </div>
                )}
                {uploadedFile && (
                  <div className="cm-attach-file-chip">
                    <FileIcon />
                    <span>{uploadedFile.name}</span>
                    <button type="button" className="cm-attach-remove" title="Remove file" onClick={() => setUploadedFile(null)}>
                      <CloseIcon />
                    </button>
                  </div>
                )}
                {uploadError && <p className="cm-upload-error">{uploadError}</p>}

                <div className="cm-composer-row">
                  <div className="cm-composer-attach-btns">
                    <button type="button" className="cm-tool" onClick={() => imageInputRef.current?.click()} disabled={uploadingImage}><ImageIcon />Photo</button>
                    {postType === "resource" && (
                      <button type="button" className="cm-tool" onClick={() => fileInputRef.current?.click()} disabled={uploadingFile}><FileIcon />File</button>
                    )}
                    {ownedLessons.length > 0 && (
                      <span className="cm-lesson-wrap">
                        <button type="button" className="cm-tool" onClick={() => setLessonMenuOpen((v) => !v)} aria-expanded={lessonMenuOpen}><FileIcon />Custom lesson</button>
                        {lessonMenuOpen && (
                          <div className="cm-lesson-menu" role="menu">
                            <div className="cm-lesson-menu-title">Your custom lessons</div>
                            {ownedLessons.map((l) => (
                              <button type="button" role="menuitem" key={l.slug} onClick={() => { setAttachedLesson(l.slug); setPostType((t) => t || "resource"); setLessonMenuOpen(false); }}>
                                {l.title}
                              </button>
                            ))}
                          </div>
                        )}
                      </span>
                    )}
                    {(uploadingImage || uploadingFile) && <span className="cm-uploading-hint">Uploading…</span>}
                  </div>
                  <div className="cm-composer-actions">
                    <span className="cm-count">{draft.length}/2000</span>
                    <button type="button" className="cm-composer-cancel" onClick={closeComposer}>Cancel</button>
                    <button type="button" className="cm-btn" disabled={!draft.trim() || posting} onClick={submitPost}>
                      {posting ? "Posting…" : "Post"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {pinNote && <p className="cm-upload-error" role="alert">{pinNote}</p>}
      {shareNote && <p className="cm-upload-error" style={{ color: "#1F7A47", background: "#E3F5EA", borderRadius: 10, padding: "10px 14px" }} role="status">{shareNote}</p>}

      <div className="cm-feed">
        {loadingPosts ? (
          <LoadingScreen small />
        ) : shownPosts.length === 0 ? (
          <p className="cm-empty">
            {savedOnly ? "Nothing saved yet. Tap the bookmark on a post to keep it here." : authorId ? "No posts yet." : <>No posts yet{profile?.company_id ? ` in ${scope === "company" ? (profile.companies?.name || "your company") : "Universal"}` : ""}. Be the first to share something!</>}
          </p>
        ) : (
          shownPosts.map((p) => {
            const isOpen = expanded.has(p.id);
            const comments = (commentsByPost[p.id] || []).filter((c) => !hiddenIds.includes(c.author_id));
            const isMine = !!user && p.author_id === user.id;
            const brand = !!p.as_brand;
            const postName = brand ? "Sentenco" : displayName(nameFor(p.author_id, p.author_name), p.author_email);
            const postItems = !user ? [] : isMine
              ? [
                  { label: "Edit post", onClick: () => { setEditError(""); setEditing({ id: p.id, text: p.content }); } },
                  ...(onPin ? [{ label: pinnedPostId === p.id ? "Unpin from profile" : "Pin to profile", onClick: () => onPin(pinnedPostId === p.id ? null : p.id) }] : []),
                  ...(isAdmin && feedPinned ? [{ label: p.feed_pinned ? "Unpin from Homeroom" : "Pin to top of Homeroom", onClick: () => toggleFeedPin(p) }] : []),
                  { label: "Delete post", danger: true, onClick: () => setDeleteTarget({ type: "post", id: p.id }) },
                ]
              : brand ? [
                  { label: "Report", onClick: () => setReportTarget({ type: "post", id: p.id, userId: p.author_id, name: postName }) },
                ]
              : p.author_id ? [
                  { label: "Message", onClick: () => navigate(`/library/messages?to=${p.author_id}`) },
                  { label: "Report", onClick: () => setReportTarget({ type: "post", id: p.id, userId: p.author_id, name: postName }) },
                  { label: "Block", danger: true, onClick: () => setBlockTarget({ userId: p.author_id, name: postName }) },
                ] : [];
            const liked = likedByMe.has(p.id);
            const likeCount = likeCounts[p.id] || 0;
            const commentCount = commentCounts[p.id] || 0;
            const type = postTypeMeta(p.post_type);
            const badge = brand ? null : teachingBadge(p.author_years_teaching);
            return (
              <div className={`cm-post${brand ? " cm-post--brand" : ""}${p.id === focusPostId ? " is-focused" : ""}`} id={`cm-post-${p.id}`} key={p.id}>
                <div className="cm-post-head">
                  {brand ? <BrandAvatar size="sm" ring={holiday} /> : <Avatar name={nameFor(p.author_id, p.author_name)} email={p.author_email} size="sm" src={photoFor(p.author_id)} ring={holiday} />}
                  <div className="cm-post-headline">
                    {brand ? (
                      <>
                        <span className="cm-post-author">Sentenco</span>
                        <span className="cm-official-tag">Official</span>
                      </>
                    ) : p.author_id ? (
                      <button type="button" className="cm-post-author cm-post-author--link" onClick={() => navigate(`/library/teacher/${p.author_id}`)}>
                        {displayName(nameFor(p.author_id, p.author_name), p.author_email)}
                      </button>
                    ) : (
                      <span className="cm-post-author">{displayName(nameFor(p.author_id, p.author_name), p.author_email)}</span>
                    )}
                    {badge && (
                      <img className="cm-badge-icon" src={badge.img} alt={badge.label} title={badge.label} />
                    )}
                    {!brand && p.author_is_mentor && <span className="cm-mentor-tag">Mentor</span>}
                    {!brand && !authorId && followingIds && p.author_id !== user?.id && followingIds.includes(p.author_id) && <span className="cm-following-tag">Following</span>}
                    <span className="cm-post-dot">·</span>
                    <span className="cm-post-time">{timeAgo(p.created_at)}</span>
                    {p.edited_at && <span className="cm-edited" title="This post was edited">edited</span>}
                    {((authorId && pinnedPostId === p.id) || (feedPinned && p.feed_pinned)) && <span className="cm-pinned-tag">Pinned</span>}
                    {type && holiday && <span className="hol-twine" aria-hidden="true" />}
                    {type && (
                      <span className={`cm-post-tag cm-post-tag--${type.key}`}>
                        <type.Icon />
                        {type.label}
                      </span>
                    )}
                  </div>
                  <MoreMenu items={postItems} label="More options for this post" />
                </div>
                {editing && editing.id === p.id ? (
                  <div className="cm-edit">
                    <textarea
                      className="cm-edit-input"
                      value={editing.text}
                      maxLength={2000}
                      rows={4}
                      autoFocus
                      aria-label="Edit your post"
                      onChange={(e) => setEditing({ id: p.id, text: e.target.value })}
                      onKeyDown={(e) => { if (boldShortcut(e, (t) => setEditing({ id: p.id, text: t }))) return; if (e.key === "Escape") setEditing(null); }}
                    />
                    {editError && <p className="cm-upload-error" role="alert">{editError}</p>}
                    <div className="cm-edit-actions">
                      <button type="button" className="cm-edit-cancel" onClick={() => setEditing(null)}>Cancel</button>
                      <button type="button" className="cm-btn" disabled={savingEdit || !editing.text.trim()} onClick={saveEdit}>{savingEdit ? "Saving…" : "Save"}</button>
                    </div>
                  </div>
                ) : (
                  <p className="cm-post-text"><RichText text={p.content} /></p>
                )}
                {p.image_url && (
                  <a href={p.image_url} target="_blank" rel="noreferrer" className="cm-post-image-link">
                    <img src={p.image_url} alt="" className="cm-post-image" />
                  </a>
                )}
                {p.lesson_slug && customLessonBySlug(p.lesson_slug) && (
                  <div className="cm-post-lesson">
                    <div className="cm-post-lesson-text">
                      <span className="cm-post-lesson-kicker">Custom lesson &middot; {customLessonBySlug(p.lesson_slug).tag}</span>
                      <span className="cm-post-lesson-title">{customLessonBySlug(p.lesson_slug).title}</span>
                      {user && savedIds && p.author_id !== user.id && (
                        <span className="cm-post-lesson-hint">{savedIds.has(p.id) ? "Saved to your Custom Lessons" : "Save this post to keep the lesson in your Custom Lessons"}</span>
                      )}
                    </div>
                    <button type="button" className="cm-btn" onClick={() => openCustomLesson(customLessonBySlug(p.lesson_slug))}>Open lesson</button>
                  </div>
                )}
                {p.file_url && (
                  <a href={p.file_url} target="_blank" rel="noreferrer" className="cm-post-file">
                    <FileIcon />
                    <span>{p.file_name || "Attached file"}</span>
                  </a>
                )}
                <div className="cm-post-actions">
                  <button type="button" className={`cm-action-btn${liked ? " is-liked" : ""}`} onClick={() => toggleLike(p.id)}>
                    <HeartIcon filled={liked} />
                    {likeCount > 0 && <span>{likeCount}</span>}
                  </button>
                  <button type="button" className="cm-action-btn cm-action-btn--comment" onClick={() => toggleExpand(p.id)}>
                    <CommentIcon />
                    {commentCount > 0 && <span>{commentCount}</span>}
                  </button>
                  {user && savedIds && (
                    <button type="button" className={`cm-action-btn cm-action-btn--save${savedIds.has(p.id) ? " is-saved" : ""}`} aria-pressed={savedIds.has(p.id)} aria-label={savedIds.has(p.id) ? "Remove from saved" : "Save post"} title={savedIds.has(p.id) ? "Remove from saved" : "Save post"} onClick={() => toggleSave(p.id)}>
                      <BookmarkIcon filled={savedIds.has(p.id)} />
                    </button>
                  )}
                </div>

                {isOpen && (
                  <div className="cm-comments">
                    {(() => {
                    const renderComment = (c, parent) => {
                      const commentBadge = teachingBadge(c.author_years_teaching);
                      // "@Name" only when answering someone other than the thread's top comment author.
                      const mention = parent && c.reply_to_author_id !== undefined && (c.reply_to_author_id || c.reply_to_name)
                        && c.reply_to_author_id !== parent.author_id
                        ? displayName(nameFor(c.reply_to_author_id, c.reply_to_name), null)
                        : null;
                      return (
                      <div className={`cm-comment ${parent ? "cm-comment--reply" : ""}`} key={c.id}>
                        <Avatar name={nameFor(c.author_id, c.author_name)} email={c.author_email} size="xs" src={photoFor(c.author_id)} />
                        <div className="cm-comment-body">
                          <div className="cm-comment-meta">
                            {c.author_id ? (
                              <button type="button" className="cm-comment-author cm-comment-author--link" onClick={() => navigate(`/library/teacher/${c.author_id}`)}>
                                {displayName(nameFor(c.author_id, c.author_name), c.author_email)}
                              </button>
                            ) : (
                              <span className="cm-comment-author">{displayName(nameFor(c.author_id, c.author_name), c.author_email)}</span>
                            )}
                            {commentBadge && (
                              <img className="cm-badge-icon cm-badge-icon--xs" src={commentBadge.img} alt={commentBadge.label} title={commentBadge.label} />
                            )}
                            {c.author_is_mentor && <span className="cm-mentor-tag cm-mentor-tag--xs">Mentor</span>}
                            <span className="cm-comment-time">{timeAgo(c.created_at)}</span>
                          </div>
                          <p className="cm-comment-text">
                            {mention && <span className="cm-mention">@{mention}</span>}
                            <RichText text={c.content} />
                          </p>
                          {repliesSupported && (
                            <button type="button" className="cm-reply-link" onClick={() => startReply(p.id, c)}>
                              Reply
                            </button>
                          )}
                        </div>
                        <MoreMenu
                          small
                          label="More options for this comment"
                          items={!user ? [] : c.author_id === user.id
                            ? [{ label: "Delete comment", danger: true, onClick: () => setDeleteTarget({ type: "comment", id: c.id, postId: p.id }) }]
                            : c.author_id ? [
                                { label: "Report", onClick: () => setReportTarget({ type: "comment", id: c.id, userId: c.author_id, name: displayName(nameFor(c.author_id, c.author_name), c.author_email) }) },
                                { label: "Block", danger: true, onClick: () => setBlockTarget({ userId: c.author_id, name: displayName(nameFor(c.author_id, c.author_name), c.author_email) }) },
                              ] : []}
                        />
                      </div>
                      );
                    };
                    const topLevel = comments.filter((c) => !c.parent_id);
                    return topLevel.map((c) => {
                      const replies = comments.filter((r) => r.parent_id === c.id);
                      const boxOpen = user && replyingTo?.postId === p.id && replyingTo?.parentId === c.id;
                      return (
                        <div className="cm-thread" key={c.id}>
                          {renderComment(c, null)}
                          {(replies.length > 0 || boxOpen) && (
                            <div className="cm-replies">
                              {replies.map((r) => renderComment(r, c))}
                              {boxOpen && (
                                <div className="cm-reply-box">
                                  <span className="cm-reply-to">
                                    Replying to <strong>{replyingTo.toName}</strong>
                                    <button type="button" onClick={() => setReplyingTo(null)} aria-label="Cancel reply">&times;</button>
                                  </span>
                                  <div className="cm-comment-composer">
                                    <input
                                      type="text"
                                      className="cm-comment-input"
                                      placeholder={`Reply to ${replyingTo.toName}`}
                                      value={replyDraft}
                                      onChange={(e) => setReplyDraft(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (boldShortcut(e, setReplyDraft)) return;
                                        if (e.key === "Enter") submitReply();
                                        if (e.key === "Escape") setReplyingTo(null);
                                      }}
                                      maxLength={600}
                                      autoFocus
                                    />
                                    <button
                                      type="button"
                                      className="cm-btn cm-btn--sm"
                                      disabled={!replyDraft.trim() || replySending}
                                      onClick={submitReply}
                                    >
                                      Reply
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    });
                    })()}
                    {commentErrors[p.id] && <p className="cm-upload-error">{commentErrors[p.id]}</p>}
                    {user && (
                      <div className="cm-comment-composer">
                        <input
                          type="text"
                          className="cm-comment-input"
                          placeholder="Write a comment…"
                          value={commentDrafts[p.id] || ""}
                          onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                          onKeyDown={(e) => { if (boldShortcut(e, (t) => setCommentDrafts((prev) => ({ ...prev, [p.id]: t })))) return; if (e.key === "Enter") submitComment(p.id); }}
                          maxLength={600}
                        />
                        <button
                          type="button"
                          className="cm-btn cm-btn--sm"
                          disabled={!(commentDrafts[p.id] || "").trim()}
                          onClick={() => submitComment(p.id)}
                        >
                          Comment
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {authMode && <AuthForm mode={authMode} onClose={() => setAuthMode(null)} />}

      <ConfirmDialog
        open={!!blockTarget}
        title={`Block ${blockTarget?.name || "this teacher"}?`}
        message="They will not be able to message you, follow you or connect with you, and you will not see each other's posts. They are not told. You can unblock them any time from Your network."
        confirmLabel="Block"
        onConfirm={async () => { const t = blockTarget; setBlockTarget(null); if (t) { await blockUser(t.userId); refreshBlocked(); } }}
        onCancel={() => setBlockTarget(null)}
      />
      <ReportDialog target={reportTarget} onClose={() => setReportTarget(null)} onBlocked={() => refreshBlocked()} />
      <ConfirmDialog
        open={!!deleteTarget}
        title={deleteTarget?.type === "post" ? "Delete this post?" : "Delete this comment?"}
        message="This can't be undone."
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteTarget.type === "post") deletePost(deleteTarget.id);
          else deleteComment(deleteTarget.id, deleteTarget.postId);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Quicksand:wght@500;600;700&display=swap');

.cmf-shell {
  --ink: #2B2A4A;
  --card: #FFFFFF;
  --muted: #8B84A3;
  --coral: #FF6B4A;
  --coral-pale: #FDECE5;
  --navy: #1B2A4A;
  --navy-dark: #12203B;
  --navy-pale: #E9ECF3;
  --hair: rgba(43,42,74,0.09);
  width: 100%;
  color: var(--ink);
  font-family: 'Quicksand', sans-serif;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.cmf-shell * { box-sizing: border-box; }

.cm-banner-block {
  border-radius: 16px; overflow: hidden; border: 1px solid var(--hair);
  box-shadow: 0 4px 14px rgba(43,42,74,0.04);
}
.cm-banner-img { width: 100%; aspect-ratio: 3 / 1; object-fit: cover; display: block; }

.cm-stats { display: flex; background: var(--card); border-top: 1px solid var(--hair); }
.cm-stat { flex: 1; display: flex; align-items: center; justify-content: center; gap: 5px; padding: 9px 4px; min-width: 0; }
.cm-stat + .cm-stat { border-left: 1px solid var(--hair); }
.cm-stat svg { width: 14px; height: 14px; color: var(--coral); flex-shrink: 0; }
.cm-stat-text { font-family: 'Quicksand', sans-serif; font-size: 11px; color: var(--muted); line-height: 1.25; }
.cm-stat-text strong { font-family: 'Fredoka', sans-serif; font-weight: 700; color: var(--ink); font-variant-numeric: tabular-nums; margin-right: 2px; }

.cm-scope-switch {
  display: flex; gap: 6px; background: var(--card); border: 1px solid var(--hair);
  border-radius: 999px; padding: 4px; width: fit-content;
}
.cm-scope-pill {
  font-family: 'Quicksand', sans-serif; font-weight: 700; font-size: 12.5px; color: var(--muted);
  background: none; border: none; border-radius: 999px; padding: 7px 16px; cursor: pointer;
}
.cm-scope-pill:hover { color: var(--ink); }
.cm-scope-pill.is-active { background: var(--ink); color: #fff; }

.cm-signin-card {
  background: var(--card); border: 1px solid var(--hair); border-radius: 16px;
  padding: 20px; text-align: center; display: flex; flex-direction: column; gap: 12px; align-items: center;
  font-size: 14px; color: var(--muted);
}

.cm-composer {
  position: relative;
  width: 100%; background: var(--card); border: 1px solid var(--hair); border-radius: 20px;
  overflow: hidden; box-shadow: 0 8px 22px rgba(43,42,74,0.06);
}
.cm-composer::before {
  content: ""; position: absolute; top: 0; left: 0; right: 0; height: 4px;
  background: linear-gradient(90deg, var(--coral) 0%, var(--navy) 100%);
}
.cm-composer-head {
  display: flex; align-items: center; gap: 12px;
  background: linear-gradient(155deg, var(--coral-pale) 0%, var(--navy-pale) 100%);
  padding: 16px 18px;
}
.cm-composer-head-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.cm-composer-greeting {
  font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 15px; color: var(--ink); margin: 0;
}
.cm-composer-input {
  display: block; width: 100%; resize: vertical; min-height: 76px;
  border: none; outline: none; padding: 16px 18px;
  font: inherit; font-size: 14.5px; color: var(--ink); background: transparent;
}
.cm-composer-input::placeholder { color: var(--muted); }
.cm-composer-foot { padding: 0 18px 16px; display: flex; flex-direction: column; gap: 10px; }
.cm-composer-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; border-top: 1px solid var(--hair); padding-top: 12px; }
.cm-composer-actions { display: flex; align-items: center; gap: 10px; }
.cm-composer-cancel {
  font-family: 'Quicksand', sans-serif; font-weight: 700; font-size: 13px; color: var(--muted);
  background: none; border: none; cursor: pointer; padding: 6px 4px;
}
.cm-composer-cancel:hover { color: var(--ink); }

.cm-composer-attach-btns { display: flex; align-items: center; gap: 6px; }
.cm-attach-btn {
  display: flex; align-items: center; justify-content: center;
  width: 32px; height: 32px; border-radius: 10px; cursor: pointer;
  color: var(--muted); border: 1px solid var(--hair);
}
.cm-attach-btn:hover { color: var(--navy); border-color: var(--navy); }
.cm-attach-btn svg { width: 16px; height: 16px; }
.cm-uploading-hint { font-family: 'Quicksand', sans-serif; font-size: 11px; color: var(--muted); }

.cm-attach-preview { position: relative; width: fit-content; }
.cm-attach-preview img { max-width: 160px; max-height: 120px; border-radius: 10px; display: block; object-fit: cover; }
.cm-post-lesson { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 10px 0 0; padding: 12px 14px; border: 1px solid var(--hair, rgba(43,42,74,0.1)); border-left: 4px solid #1B2A4A; border-radius: 12px; background: #F7F8FB; }
.cm-post-lesson-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.cm-post-lesson-hint { margin-top: 2px; font-size: 12.5px; font-weight: 600; color: #6B6E96; }
.cm-post-lesson-kicker { font-size: 10.5px; font-weight: 800; letter-spacing: 0.07em; text-transform: uppercase; color: #6B6E96; }
.cm-post-lesson-title { font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 15px; color: #1B2A4A; overflow-wrap: anywhere; }
.cm-attach-file-chip {
  position: relative; display: flex; align-items: center; gap: 8px; width: fit-content;
  background: #FDFCFA; border: 1px solid var(--hair); border-radius: 10px; padding: 8px 30px 8px 10px;
  font-family: 'Quicksand', sans-serif; font-size: 12.5px; color: var(--ink);
}
.cm-attach-file-chip svg { width: 15px; height: 15px; color: var(--muted); flex-shrink: 0; }
.cm-attach-remove {
  position: absolute; top: -6px; right: -6px; width: 20px; height: 20px; border-radius: 50%;
  background: var(--ink); color: #fff; border: none; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
}
.cm-attach-remove svg { width: 10px; height: 10px; }
.cm-upload-error { font-family: 'Quicksand', sans-serif; font-size: 11.5px; color: #C0392B; margin: 0; }

.cm-type-picker { display: flex; flex-wrap: wrap; gap: 8px; }
.cm-type-pill {
  display: flex; align-items: center; gap: 6px;
  background: #FDFCFA; border: 1px solid var(--hair); border-radius: 999px;
  padding: 6px 12px 6px 10px; cursor: pointer;
  font-family: 'Quicksand', sans-serif; font-weight: 700; font-size: 12px; color: var(--muted);
}
.cm-type-pill svg { width: 14px; height: 14px; }
.cm-type-pill:hover { border-color: var(--coral); color: var(--coral); }
.cm-type-pill.is-active { background: var(--coral); border-color: var(--coral); color: #fff; }

.cm-avatar {
  flex-shrink: 0; width: 40px; height: 40px; border-radius: 50%;
  color: #fff; font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 14px;
  display: flex; align-items: center; justify-content: center;
}
.cm-avatar--sm { width: 40px; height: 40px; font-size: 14px; }
.cm-avatar--xs { width: 30px; height: 30px; font-size: 12px; }

.cm-btn {
  font-family: 'Quicksand', sans-serif; font-weight: 700; font-size: 13.5px;
  color: #fff; background: var(--coral); border: none; border-radius: 999px;
  padding: 9px 20px; cursor: pointer; white-space: nowrap;
}
.cm-btn:disabled { opacity: 0.45; cursor: default; }
.cm-btn--sm { padding: 6px 14px; font-size: 12.5px; }
.cm-composer-actions .cm-btn { background: var(--navy); }
.cm-composer-actions .cm-btn:not(:disabled):hover { background: var(--navy-dark); }

.cm-feed { display: flex; flex-direction: column; gap: 12px; }
.cm-empty { text-align: center; color: var(--muted); font-size: 13.5px; padding: 20px 0; }

.cm-post {
  background: var(--card); border: 1px solid var(--hair); border-left: 3px solid var(--coral);
  border-radius: 4px 16px 16px 4px; padding: 16px;
  box-shadow: 0 4px 14px rgba(27,42,74,0.05);
  transition: box-shadow 0.4s, border-color 0.4s;
}
.cm-post.is-focused { border-color: var(--navy); box-shadow: 0 0 0 3px rgba(27,42,74,0.14); }
.cm-post-head { display: flex; align-items: center; gap: 10px; }
.cm-post-headline { display: flex; align-items: center; flex-wrap: wrap; row-gap: 4px; gap: 6px; min-width: 0; }
.cm-post-author { font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 16.5px; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cm-post-author--link { background: none; border: none; padding: 0; cursor: pointer; }
.cm-post-author--link:hover { color: var(--coral); text-decoration: underline; }
.cm-post-dot { color: var(--muted); font-size: 12px; }
.cm-post-time { font-size: 13px; color: var(--muted); white-space: nowrap; }
.cm-post-text { font-size: 14.5px; line-height: 1.6; color: var(--ink); margin: 10px 0 10px; white-space: pre-wrap; }

.cm-post-image-link { display: block; margin: 0 0 10px; }
.cm-post-image { width: 100%; max-height: 320px; object-fit: cover; border-radius: 12px; display: block; }
.cm-post-file {
  display: flex; align-items: center; gap: 8px; width: fit-content;
  background: var(--coral-pale); border-radius: 10px; padding: 8px 12px; margin: 0 0 10px;
  font-family: 'Quicksand', sans-serif; font-size: 12.5px; font-weight: 700; color: var(--coral); text-decoration: none;
}
.cm-post-file svg { width: 15px; height: 15px; }

.cm-post-tag {
  display: flex; align-items: center; gap: 4px;
  font-family: 'Quicksand', sans-serif; font-weight: 700; font-size: 10.5px;
  border-radius: 999px; padding: 2px 9px 2px 7px; margin-left: 2px;
}
.cm-post-tag svg { width: 11px; height: 11px; }
.cm-post-tag--tip { background: var(--coral-pale); color: var(--coral); }
.cm-post-tag--question { background: var(--navy-pale); color: var(--navy); }
.cm-post-tag--resource { background: var(--coral-pale); color: var(--coral); }

.cm-badge-icon { height: 22px; width: auto; display: block; }
.cm-badge-icon--xs { height: 16px; }
.cm-mentor-tag {
  font-family: 'Quicksand', sans-serif; font-weight: 800; font-size: 9.5px; letter-spacing: 0.04em;
  text-transform: uppercase; color: var(--navy); background: var(--navy-pale);
  padding: 2px 7px; border-radius: 999px;
}
.cm-official-tag {
  font-family: 'Quicksand', sans-serif; font-weight: 800; font-size: 9.5px; letter-spacing: 0.04em;
  text-transform: uppercase; color: #fff; background: var(--coral);
  padding: 2px 7px; border-radius: 999px;
}
.cm-avatar--brand { background: #fff !important; box-shadow: inset 0 0 0 1.5px var(--coral-pale); }
.cm-avatar--brand img { width: 62%; height: 62%; object-fit: contain; }
.cm-as { display: inline-flex; gap: 2px; padding: 3px; border-radius: 999px; background: #F1F3F8; }
.cm-as-pill { display: inline-flex; align-items: center; gap: 5px; border: none; background: none; border-radius: 999px; padding: 5px 11px; font-family: 'Quicksand', sans-serif; font-weight: 700; font-size: 12.5px; color: var(--muted); cursor: pointer; }
.cm-as-pill img { width: 14px; height: 14px; object-fit: contain; }
.cm-as-pill.is-active { background: #fff; color: var(--ink); box-shadow: 0 1px 3px rgba(27,42,74,0.15); }
.cm-mentor-tag--xs { font-size: 8.5px; padding: 1px 6px; }

.cm-post-actions { display: flex; align-items: center; gap: 4px; }
.cm-action-btn {
  display: flex; align-items: center; gap: 6px;
  background: none; border: none; padding: 6px 10px; margin-left: -10px; border-radius: 10px; cursor: pointer;
  font-family: 'Quicksand', sans-serif; font-weight: 700; font-size: 12.5px; color: var(--muted);
}
.cm-action-btn svg { width: 17px; height: 17px; }
.cm-action-btn:hover { background: var(--coral-pale); color: var(--coral); }
.cm-action-btn.is-liked { color: var(--coral); }
.cm-action-btn--comment:hover { background: var(--navy-pale); color: var(--navy); }

.cm-icon-btn {
  margin-left: auto; flex-shrink: 0; width: 28px; height: 28px; border-radius: 50%;
  border: none; background: none; color: var(--muted); cursor: pointer;
  display: flex; align-items: center; justify-content: center;
}
.cm-icon-btn:hover { background: var(--coral-pale); color: var(--coral); }
.cm-icon-btn svg { width: 14px; height: 14px; }
.cm-icon-btn--xs { width: 22px; height: 22px; }
.cm-icon-btn--xs svg { width: 12px; height: 12px; }

.cm-comments { margin-top: 6px; padding-top: 12px; border-top: 1px solid var(--hair); display: flex; flex-direction: column; gap: 10px; }
.cm-comment { display: flex; align-items: flex-start; gap: 8px; }
.cm-comment-body { flex: 1; }
.cm-comment-meta { display: flex; align-items: center; gap: 8px; margin-bottom: 2px; }
.cm-comment-author { font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 14.5px; color: var(--ink); }
.cm-comment-author--link { background: none; border: none; padding: 0; cursor: pointer; }
.cm-comment-author--link:hover { color: var(--coral); text-decoration: underline; }
.cm-comment-time { font-size: 12px; color: var(--muted); }
.cm-comment-text { font-size: 13px; line-height: 1.45; color: var(--ink); margin: 0; }
.cm-comment-composer { display: flex; gap: 8px; align-items: center; margin-top: 4px; }
.cm-thread { display: flex; flex-direction: column; gap: 8px; }
.cm-replies { margin-left: 15px; padding-left: 21px; border-left: 2px solid var(--hair); display: flex; flex-direction: column; gap: 8px; }
.cm-comment--reply .cm-comment-author { font-size: 13.5px; }
.cm-mention { color: var(--coral); font-weight: 700; margin-right: 4px; }
.cm-reply-link {
  background: none; border: none; padding: 2px 0 0; margin: 0; cursor: pointer;
  font: inherit; font-size: 12px; font-weight: 700; color: var(--muted);
}
.cm-reply-link:hover { color: var(--coral); text-decoration: underline; }
.cm-reply-box { display: flex; flex-direction: column; gap: 4px; }
.cm-reply-to { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted); }
.cm-reply-to strong { color: var(--ink); font-weight: 700; }
.cm-reply-to button { background: none; border: none; padding: 0 2px; cursor: pointer; font-size: 15px; line-height: 1; color: var(--muted); }
.cm-reply-to button:hover { color: var(--coral); }
.cm-comment-input {
  flex: 1; border: 1px solid var(--hair); border-radius: 999px; padding: 8px 14px;
  font: inherit; font-size: 12.5px; color: var(--ink); background: #FDFCFA;
}
.cm-comment-input:focus { outline: none; border-color: var(--coral); }

/* Town Square: soft cards */
.cmf-shell { gap: 14px; --sand: #E7EAF2; }
.cm-composer { border: none; border-radius: 22px; overflow: visible; box-shadow: 0 1px 2px rgba(27,42,74,0.04), 0 10px 28px -18px rgba(27,42,74,0.22); }
.cm-composer::before { display: none; }
.cm-composer-head { background: none; padding: 18px 20px 0; }
.cm-composer-greeting { font-size: 16px; }
.cm-composer-input { background: transparent; padding: 10px 20px 8px; font-size: 15px; font-weight: 600; line-height: 1.5; }
.cm-composer-foot { padding: 0 20px 16px; }
.cm-composer-row { border-top: none; padding-top: 4px; }
.cm-type-pill { background: var(--sand); border: none; padding: 7px 13px 7px 11px; font-size: 13px; }
.cm-type-pill:hover { background: var(--coral-pale); color: #E0502F; }
.cm-type-pill.is-active { background: var(--coral-pale); color: #E0502F; }
.cm-attach-btn { border: none; background: var(--sand); }
.cm-composer-actions .cm-btn { background: var(--coral); }
.cm-composer--closed { padding: 0; overflow: hidden; }
.cm-cl-top { display: flex; align-items: center; gap: 12px; padding: 14px 16px 12px; }
.cm-cl-fake { flex: 1; text-align: left; border: none; background: var(--sand); border-radius: 999px; padding: 12px 18px; font-family: 'Quicksand', sans-serif; font-size: 14.5px; font-weight: 600; color: var(--muted); cursor: pointer; }
.cm-cl-fake:hover { background: #dde1ec; }
.cm-cl-actions { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; border-top: 1px solid var(--hair); padding: 6px 8px; }
.cm-cl-act { border: none; background: none; border-radius: 14px; padding: 10px 4px; display: flex; align-items: center; justify-content: center; gap: 7px; font-family: 'Quicksand', sans-serif; font-size: 13px; font-weight: 700; color: var(--ink); cursor: pointer; }
.cm-cl-act:hover { background: #F4F6FB; }
.cm-cl-act svg { width: 18px; height: 18px; }
.cm-cl-act--tip svg { color: #C99A1A; } .cm-cl-act--question svg { color: #3D87C7; } .cm-cl-act--resource svg { color: var(--coral); }
.cm-cl-act--photo svg { color: #3F9E6B; } .cm-cl-act--lesson svg { color: #7A5C8E; }
.cm-composer--open { padding: 18px 20px 4px; }
.cm-co-head { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.cm-co-title { flex: 1; font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 18px; margin: 0; color: var(--ink); }
.cm-co-as { display: block; font-family: 'Quicksand', sans-serif; font-weight: 700; font-size: 11.5px; color: var(--muted); line-height: 1.2; }
.cm-co-close { width: 34px; height: 34px; border-radius: 50%; border: none; background: var(--sand); color: var(--muted); display: flex; align-items: center; justify-content: center; cursor: pointer; }
.cm-co-close:hover { color: var(--ink); }
.cm-co-close svg { width: 14px; height: 14px; }
.cm-composer--open .cm-composer-input { padding: 12px 2px 8px; font-size: 16px; min-height: 104px; }
.cm-composer--open .cm-composer-foot { padding: 0 0 16px; }
.cm-composer--open .cm-composer-row { border-top: 1px solid var(--hair); padding-top: 12px; }
.cm-type-pill--tip.is-active { background: #FFF4D6; color: #7A5C0C; }
.cm-type-pill--question.is-active { background: #E3F0FB; color: #1B4F7A; }
.cm-type-pill--resource.is-active { background: var(--coral-pale); color: #C2411F; }
.cm-tool { display: inline-flex; align-items: center; gap: 6px; border: none; background: var(--sand); border-radius: 999px; padding: 8px 14px; font-family: 'Quicksand', sans-serif; font-size: 13px; font-weight: 700; color: var(--ink); cursor: pointer; }
.cm-tool:hover:not(:disabled) { background: #dde1ec; }
.cm-tool:disabled { opacity: 0.5; cursor: default; }
.cm-tool svg { width: 16px; height: 16px; }
.cm-composer-attach-btns { flex-wrap: wrap; }
.cm-lesson-wrap { position: relative; }
.cm-lesson-menu { position: absolute; z-index: 20; bottom: calc(100% + 8px); left: 0; width: 280px; max-height: 260px; overflow-y: auto; background: #fff; border-radius: 16px; padding: 8px; box-shadow: 0 12px 34px rgba(43,42,74,0.2), 0 0 0 1px var(--hair); }
.cm-lesson-menu-title { font-size: 11.5px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); font-weight: 700; padding: 6px 8px; }
.cm-lesson-menu button { display: block; width: 100%; text-align: left; border: none; background: none; border-radius: 10px; padding: 9px 10px; font-family: 'Quicksand', sans-serif; font-size: 13px; font-weight: 700; color: var(--ink); cursor: pointer; }
.cm-lesson-menu button:hover { background: #F4F6FB; }
.cm-count { font-size: 12.5px; font-weight: 700; color: var(--muted); font-variant-numeric: tabular-nums; }
@media (max-width: 560px) { .cm-cl-act span { display: none; } }
.cm-composer-actions .cm-btn:not(:disabled):hover { background: #E0502F; }
.cm-btn:hover:not(:disabled) { background: #E0502F; }
.cm-feed { gap: 14px; }
.cm-post { border: none; border-radius: 22px; padding: 18px 20px; box-shadow: 0 1px 2px rgba(27,42,74,0.04), 0 10px 28px -18px rgba(27,42,74,0.22); }
.cm-post.is-focused { box-shadow: 0 0 0 3px rgba(255,107,74,0.35); }
/* Official Sentenco posts: a soft coral ring so they stand out a little. */
.cm-post--brand { position: relative; box-shadow: 0 0 0 1.5px #FBD5CB, 0 10px 28px -18px rgba(255,107,74,0.45); }
.cm-post-head { align-items: center; }
.cm-post-text { font-size: 14.5px; font-weight: 600; margin: 12px 0; }
.cm-post-text strong, .cm-comment-text strong { font-weight: 800; }
.cm-post-tag { margin-left: auto; font-size: 11.5px; padding: 2px 10px; }
.cm-post-headline { flex: 1; }
.cm-post-tag--tip { background: #FFF4D6; color: #7A5C0C; }
.cm-post-tag--question { background: #E3F0FB; color: #1B4F7A; }
.cm-post-tag--resource { background: var(--coral-pale); color: #E0502F; }
.cm-post-lesson { border: none; border-radius: 16px; box-shadow: 0 0 0 1px var(--hair); background: #fff; }
.cm-post-actions { border-top: 1px solid var(--hair); margin-top: 10px; padding-top: 8px; gap: 6px; }
.cm-action-btn { margin-left: 0; border-radius: 999px; padding: 6px 12px; }
.cm-action-btn.is-liked { background: var(--coral-pale); }
.cm-icon-btn { margin-left: 0; }
.cm-comment-input { background: var(--sand); border: none; }
.cm-signin-card { border: none; border-radius: 22px; box-shadow: 0 10px 28px -18px rgba(27,42,74,0.22); }
.cm-following-tag { font-size: 11px; font-weight: 700; color: #1F6B45; background: #E4F3EA; border-radius: 999px; padding: 2px 9px; white-space: nowrap; }
.cm-more { position: relative; display: flex; }
.cm-more-menu { position: absolute; top: calc(100% + 6px); right: 0; z-index: 30; min-width: 150px; background: #fff; border-radius: 16px; padding: 6px; box-shadow: 0 12px 34px rgba(43,42,74,0.2), 0 0 0 1px rgba(43,42,74,0.1); }
.cm-more-menu button { display: block; width: 100%; text-align: left; border: none; background: none; border-radius: 10px; padding: 10px 12px; font-family: 'Quicksand', sans-serif; font-size: 14px; font-weight: 700; color: #2B2A4A; cursor: pointer; }
.cm-more-menu button:hover { background: #F1F3F8; }
.cm-more-menu button.is-danger { color: #B3261E; }
.cm-more-menu button:focus-visible { outline: 3px solid #1B2A4A; outline-offset: 2px; }
.cm-more .cm-icon-btn svg { width: 16px; height: 16px; }
.cm-more .cm-icon-btn--xs svg { width: 14px; height: 14px; }
.cm-action-btn--save { margin-left: auto; }
.cm-action-btn--save.is-saved { color: #1B2A4A; }
.cm-action-btn--save.is-saved:hover { background: #E9ECF3; color: #1B2A4A; }
.cm-edited { font-size: 12px; font-weight: 600; color: #8B84A3; font-style: italic; }
.cm-pinned-tag { font-size: 11px; font-weight: 700; color: #7A5C0C; background: #FFF4D6; border-radius: 999px; padding: 2px 9px; white-space: nowrap; }
.cm-edit { margin: 10px 0; }
.cm-edit-input { width: 100%; resize: vertical; border: 1.5px solid rgba(43,42,74,0.14); border-radius: 18px; padding: 12px 14px; font-family: 'Quicksand', sans-serif; font-size: 14.5px; font-weight: 600; line-height: 1.55; color: #2B2A4A; outline: none; background: #fff; }
.cm-edit-input:focus { border-color: #FF6B4A; }
.cm-edit-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
.cm-edit-cancel { border: none; background: #F1F3F8; color: #2B2A4A; border-radius: 999px; padding: 9px 18px; font-family: 'Quicksand', sans-serif; font-size: 13.5px; font-weight: 700; cursor: pointer; }
.cm-edit-cancel:hover { background: #E7EAF2; }
.cm-avatar--photo { overflow: hidden; padding: 0; }
.cm-avatar--photo img { width: 100%; height: 100%; object-fit: cover; display: block; border-radius: 50%; }
`;
