import { useState, useEffect, useRef } from "react";
import { SHOW_LETTER_BOARD } from "./featureFlags.js";
import { SUPPORT_EMAIL } from "./siteConfig.js";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { supabase } from "./supabaseClient";
import AuthForm from "./AuthForm";
import AccountMenu from "./AccountMenu.jsx";
import NotificationPanel from "./NotificationPanel.jsx";
import { DOCK_CSS, HomeIcon } from "./HeaderDock.jsx";
import { CSS as LIBRARY_CSS } from "./Library";

// Shared top nav for pages that live outside Library.jsx's own render tree
// (Speaking modality hubs/tracks, Grammar Foundation module pages) but
// should still show the same Homeroom/Articles/.../Listening bar so a
// student never loses their way back to the rest of the app. This is a
// self-contained copy of Library.jsx's own <header className="gc-band">
// block -- duplicated rather than extracted-and-shared with Library.jsx
// itself, to avoid any risk of touching Library.jsx's already-working
// internals. If the two ever drift, this is the file to reconcile.

const CATEGORIES = ["Articles", "Reading", "Speaking", "Grammar", "Vocabulary", "Writing", "Listening"];
// Dictionary / Grammar Checker / Translator in the search bar are paused for now.
// The code (picker, /library/search page, api endpoints) is kept; flip to true to bring it back.
const LOOKUP_TOOLS_ENABLED = false;

const SEARCH_MODES = [
  { key: "dictionary", label: "Dictionary" },
  { key: "grammar", label: "Grammar Checker" },
  { key: "translator", label: "Translator" },
];

// Route prefixes that belong to a category but live outside /library's own
// query-string-driven category switch. Extend this list as more standalone
// hub/track pages are added under a modality or module family.
const SPEAKING_PREFIXES = ["/library/forge", "/library/relay", "/library/ascend", "/library/bridge", "/library/derive", "/library/sequence", "/library/shift"];
const GRAMMAR_PREFIX = "/library/grammar/";
const LISTENING_PREFIX = "/library/listening/";

function activeCategoryFor(pathname) {
  if (SPEAKING_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"))) return "Speaking";
  if (pathname.startsWith(GRAMMAR_PREFIX)) return "Grammar";
  if (pathname.startsWith(LISTENING_PREFIX)) return "Listening";
  return null;
}

function SendIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M10 15.5V5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M5.5 10 10 5.5 14.5 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ModeIcon({ mode }) {
  if (mode === "dictionary") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v15H6.5A2.5 2.5 0 0 0 4 19.5v-15Z" />
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      </svg>
    );
  }
  if (mode === "grammar") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m18 2 4 4-13 13H5v-4Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20" />
      <path d="M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20Z" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H9l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5v-8Z" />
    </svg>
  );
}

export default function LibraryHeader() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, plan, planInfo, signOut } = useAuth();
  // Trial / free-access status for the account menu chip and the "ending soon" bar.
  const accessEnds = planInfo.source === "trial" || planInfo.source === "grant" ? planInfo.endsAt : null;
  const accessDaysLeft = accessEnds ? Math.max(1, Math.ceil((new Date(accessEnds).getTime() - Date.now()) / 86400000)) : null;
  const [endingBarHidden, setEndingBarHidden] = useState(() => {
    try { return sessionStorage.getItem("sentenco-ending-bar-hidden") === "1"; } catch { return false; }
  });
  const isAdmin = user?.email?.toLowerCase() === "caldrin1999@gmail.com";

  const [query, setQuery] = useState("");
  const [authMode, setAuthMode] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const notifWrapRef = useRef(null);
  const accountWrapRef = useRef(null);
  const unreadNotifCount = notifications.filter((n) => !n.read_at).length;
  const [unreadMessageCount, setUnreadMessageCount] = useState(0);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [searchModeMenuOpen, setSearchModeMenuOpen] = useState(false);
  const [searchMode, setSearchMode] = useState(null);
  const [promptQuery, setPromptQuery] = useState("");
  const searchWrapRef = useRef(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const hsearchRef = useRef(null);

  const activeCategory = activeCategoryFor(location.pathname);
  const onConvo = location.pathname.startsWith("/library/messages");
  const onNetwork = location.pathname.startsWith("/library/network");
  const onJustTalk = location.pathname.startsWith("/library/just-talk");
  const hideNav = onConvo || onNetwork || location.pathname.startsWith("/library/teacher/") || location.pathname.startsWith("/library/admin/reports") || location.pathname.startsWith("/library/subscription");
  const dockMode = hideNav && !!user;
  const onMyProfile = onNetwork || (!!user && location.pathname === `/library/teacher/${user.id}`);

  useEffect(() => { if (searchOpen) hsearchRef.current?.focus(); }, [searchOpen]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setSearchModeMenuOpen(false);
      }
      if (notifWrapRef.current && !notifWrapRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      // Profile menu closes on any click outside it (bell, Convo, search, page), so only one menu is open at a time.
      if (accountWrapRef.current && !accountWrapRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!user) { setAvatarUrl(null); return; }
    supabase.from("profiles").select("avatar_url").eq("id", user.id).maybeSingle().then(({ data }) => {
      setAvatarUrl(data?.avatar_url || null);
    });
  }, [user]);

  useEffect(() => {
    if (!user) { setNotifications([]); return; }
    supabase
      .from("notifications")
      .select("id, type, actor_id, actor_name, post_id, read_at, created_at")
      .eq("recipient_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }) => setNotifications(data || []));
  }, [user]);

  useEffect(() => {
    if (!user) { setUnreadMessageCount(0); return; }
    async function loadUnreadMessages() {
      const { data: convos } = await supabase
        .from("conversations")
        .select("id")
        .or(`user_a_id.eq.${user.id},user_b_id.eq.${user.id}`);
      const ids = (convos || []).map((c) => c.id);
      if (!ids.length) { setUnreadMessageCount(0); return; }
      const { count } = await supabase
        .from("messages")
        .select("id", { count: "exact", head: true })
        .in("conversation_id", ids)
        .is("read_at", null)
        .neq("sender_id", user.id);
      setUnreadMessageCount(count || 0);
    }
    loadUnreadMessages();
    const channel = supabase
      .channel(`unread-badge-${user.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, loadUnreadMessages)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages" }, loadUnreadMessages)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  function openNotifPanel() {
    setNotifOpen((wasOpen) => !wasOpen);
  }

  function markAllNotificationsRead() {
    const unreadIds = notifications.filter((n) => !n.read_at).map((n) => n.id);
    if (!unreadIds.length) return;
    const now = new Date().toISOString();
    setNotifications((prev) => prev.map((n) => (n.read_at ? n : { ...n, read_at: now })));
    // The request only goes out once it is awaited or .then()-ed, so it must be chained.
    supabase.from("notifications").update({ read_at: now }).eq("recipient_id", user.id).is("read_at", null)
      .then(({ error }) => { if (error) console.error("mark all notifications read failed:", error); });
  }

  function markNotificationRead(n) {
    if (n.read_at) return;
    const now = new Date().toISOString();
    setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read_at: now } : x)));
    supabase.from("notifications").update({ read_at: now }).eq("id", n.id)
      .then(({ error }) => { if (error) console.error("mark notification read failed:", error); });
  }

  function goToNotification(n) {
    setNotifOpen(false);
    markNotificationRead(n);
    if (n.type === "code_redeemed") {
      navigate("/library/admin/access");
      return;
    }
    if (n.type === "qr_payment") {
      navigate("/library/admin/payments");
      return;
    }
    if (n.type.startsWith("payment_")) {
      navigate("/library/subscription");
      return;
    }
    if (["connect_request", "connect_accepted", "new_follower"].includes(n.type) && n.actor_id) {
      navigate(`/library/teacher/${n.actor_id}`);
      return;
    }
    navigate(n.post_id ? `/library/community?post=${n.post_id}` : "/library/community");
  }

  function changeCategory(cat) {
    navigate(`/library?cat=${encodeURIComponent(cat)}`);
  }

  function pickSearchMode(key) {
    setSearchModeMenuOpen(false);
    if (plan !== "pro_plus") {
      navigate("/library/subscription");
      return;
    }
    setSearchMode(key);
    setPromptQuery("");
  }

  function clearSearchMode() {
    setSearchMode(null);
    setPromptQuery("");
  }

  function submitSearchMode() {
    const q = promptQuery.trim();
    if (!q || !searchMode) return;
    navigate(`/library/search?mode=${searchMode}&q=${encodeURIComponent(q)}`);
    setPromptQuery("");
    setSearchMode(null);
  }

  function submitLibrarySearch() {
    const q = query.trim();
    navigate(q ? `/library?q=${encodeURIComponent(q)}` : "/library");
  }

  // The bell and its panel. On the social pages it lives inside the centered switcher; elsewhere it sits on the right.
  const bellNode = (inDock) => (
    <div className={`notif-wrap${inDock ? " gc-dock-bellwrap" : ""}`} ref={notifWrapRef}>
      <button
        type="button"
        className={inDock ? `gc-dock-btn gc-dock-bellbtn${notifOpen ? " is-on" : ""}` : `notif-btn${unreadNotifCount > 0 ? " has-unread" : ""}`}
        onClick={openNotifPanel}
        aria-label="Notifications"
        aria-expanded={notifOpen}
        title="Notifications"
      >
        <BellIcon />
        {unreadNotifCount > 0 && (inDock ? <i className="gc-dock-dot" aria-label="Unread notifications" /> : <span className="notif-dot" />)}
      </button>
      {notifOpen && <NotificationPanel notifications={notifications} onGo={goToNotification} onRead={markNotificationRead} onMarkAll={markAllNotificationsRead} />}
    </div>
  );

  return (
    <>
      <style>{LIBRARY_CSS}{DOCK_CSS}</style>
      <header className="gc-band">
        <div className={`gc-topbar${dockMode ? " has-dock" : ""}`}>
          <div className="gc-topbar-left">
            <a href="/library" className="gc-header-brand" onClick={(e) => { e.preventDefault(); navigate("/library"); }}>
              <img src="/logo-sentenco.png" alt="" className="gc-header-logo" />entenco
            </a>
            {dockMode && (
              <div className={`gc-hsearch${searchOpen ? " is-open" : ""}`}>
                <button type="button" className="gc-hsearch-btn" onClick={() => setSearchOpen((o) => !o)} aria-label="Search teachers and posts" aria-expanded={searchOpen} title="Search teachers and posts">
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="9" cy="9" r="6.2" /><line x1="13.6" y1="13.6" x2="18" y2="18" /></svg>
                </button>
                {searchOpen && (
                  <input
                    ref={hsearchRef}
                    className="gc-hsearch-input"
                    type="text"
                    placeholder="Search teachers and posts…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { e.preventDefault(); submitLibrarySearch(); setSearchOpen(false); }
                      if (e.key === "Escape") setSearchOpen(false);
                    }}
                    onBlur={() => { if (!query.trim()) setSearchOpen(false); }}
                  />
                )}
              </div>
            )}
          </div>
          <div className="gc-sections">
            <button
              className={`gc-sec-tab ${activeCategory === null && !onConvo && !onJustTalk ? "is-active" : ""}`}
              onClick={() => navigate("/library")}
            >
              Homeroom
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                className={`gc-sec-tab ${activeCategory === cat ? "is-active" : ""}`}
                onClick={() => changeCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="gc-topbar-actions">
            {/* The search bar lives only in the Homeroom (the main Library page). */}
            {false && (
            <div className={`gc-search ${searchMode ? "has-mode" : ""}`} ref={searchWrapRef}>
              <div className="gc-search-icon-wrap">
                {LOOKUP_TOOLS_ENABLED ? (
                  <button
                    type="button"
                    className="gc-search-icon-btn"
                    onClick={() => setSearchModeMenuOpen((o) => !o)}
                    title="Dictionary, Grammar & Translator"
                    aria-label="Open Dictionary, Grammar & Translator"
                    aria-expanded={searchModeMenuOpen}
                  >
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                      <circle cx="9" cy="9" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                      <line x1="13.6" y1="13.6" x2="18" y2="18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                  </button>
                ) : (
                  <span className="gc-search-icon-btn gc-search-icon-btn--static" aria-hidden="true">
                    <svg viewBox="0 0 20 20">
                      <circle cx="9" cy="9" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                      <line x1="13.6" y1="13.6" x2="18" y2="18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                  </span>
                )}
                {searchModeMenuOpen && (
                  <div className="gc-search-mode-menu">
                    <div className="gc-search-mode-heading">Look something up</div>
                    {SEARCH_MODES.map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        className={`gc-search-mode-item gc-search-mode-item--${m.key}`}
                        onClick={() => pickSearchMode(m.key)}
                      >
                        <span className="gc-search-mode-icon"><ModeIcon mode={m.key} /></span>
                        {m.label}
                        {plan !== "pro_plus" && <span className="gc-search-mode-lock">Pro+</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {searchMode && (
                <span className={`gc-search-pill gc-search-pill--${searchMode}`}>
                  <ModeIcon mode={searchMode} />
                  {SEARCH_MODES.find((m) => m.key === searchMode)?.label}
                  <button type="button" className="gc-search-pill-x" onClick={clearSearchMode} aria-label="Clear mode">×</button>
                </span>
              )}
              <input
                type="text"
                placeholder={searchMode ? `Ask ${SEARCH_MODES.find((m) => m.key === searchMode)?.label}…` : "Search teachers and posts…"}
                value={searchMode ? promptQuery : query}
                onChange={(e) => (searchMode ? setPromptQuery(e.target.value) : setQuery(e.target.value))}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  if (searchMode) submitSearchMode();
                  else submitLibrarySearch();
                }}
              />
              {searchMode && (
                <button
                  type="button"
                  className="gc-search-send-btn"
                  onClick={submitSearchMode}
                  disabled={!promptQuery.trim()}
                  aria-label="Submit"
                >
                  <SendIcon />
                </button>
              )}
            </div>
            )}
            {!user ? (
              <>
                <button className="gc-btn" onClick={() => setAuthMode("login")}>Log in</button>
                <button className="gc-btn primary" onClick={() => setAuthMode("signup")}>Sign up</button>
              </>
            ) : (
              <>
                {!hideNav && (
                  <button
                    type="button"
                    className={`notif-btn${unreadMessageCount > 0 ? " has-unread" : ""}${onConvo ? " is-current" : ""}`}
                    onClick={() => navigate("/library/messages")}
                    aria-label="Convo"
                    title="Convo"
                  >
                    <ChatIcon />
                    {unreadMessageCount > 0 && <span className="notif-dot" />}
                  </button>
                )}
                {!dockMode && bellNode(false)}
                {dockMode && (
            <nav className="gc-dock" aria-label="Social pages">
              <button type="button" className="gc-dock-btn" onClick={() => navigate("/library")}><HomeIcon /><span>Homeroom</span></button>
              <button type="button" className={`gc-dock-btn${onConvo ? " is-on" : ""}`} onClick={() => navigate("/library/messages")} aria-current={onConvo ? "page" : undefined}><ChatIcon /><span>Convo</span>{unreadMessageCount > 0 && <i className="gc-dock-dot" aria-label="Unread messages" />}</button>
              <button type="button" className={`gc-dock-btn${onMyProfile ? " is-on" : ""}`} onClick={() => navigate(`/library/teacher/${user.id}`)} aria-current={onMyProfile ? "page" : undefined}><UserIcon /><span>Profile</span></button>
              {bellNode(true)}
            </nav>
                )}
                <div className="account-wrap" ref={accountWrapRef}>
                  <button className="avatar-btn" onClick={() => setMenuOpen((m) => !m)} aria-label="Account menu">
                    {avatarUrl ? <img src={avatarUrl} alt="" className="avatar-btn-img" /> : <UserIcon />}
                  </button>
                  {menuOpen && (
                    <AccountMenu user={user} planInfo={planInfo} isAdmin={isAdmin} navigate={navigate} onClose={() => setMenuOpen(false)} onCustomLessons={() => changeCategory("Customized Lessons")} onSignOut={signOut} />
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {!hideNav && (
        <div className="gc-navbar">

          <div className="gc-editions">
            {SHOW_LETTER_BOARD && (
              <>
              <a href="/library/letter-board" className={`gc-ed-spark ${location.pathname.startsWith("/library/letter-board") ? "is-active" : ""}`}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.6" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.6" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.6" /></svg>
                Letter Board
              </a>
              <span className="gc-editions-sep" />
              </>
            )}
            <a href="/library/spark" className="gc-ed-spark">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z"/></svg>
              Spark Class
            </a>
            <span className="gc-editions-sep" />
            {/* Just Talk is the owner's private course, so only the owner sees it here */}
            {isAdmin && (
              <>
                <button className={`gc-ed-curr ${onJustTalk ? "is-active" : ""}`} onClick={() => navigate("/library/just-talk")}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" /></svg>
                  Just Talk
                </button>
                <span className="gc-editions-sep" />
              </>
            )}
            <button className="gc-ed-curr" onClick={() => navigate("/library/curriculum")}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 7c-1.6-1.1-4.2-1.6-6.5-1.2v12.5c2.3-.4 4.9.1 6.5 1.2m0-12.5c1.6-1.1 4.2-1.6 6.5-1.2v12.5c-2.3-.4-4.9.1-6.5 1.2M12 7v11"/></svg>
              Curriculum
            </button>
          </div>
        </div>
        )}
      </header>
      {accessDaysLeft && accessDaysLeft <= 2 && !endingBarHidden && (
        <div style={{ background: "#1B2A4A", color: "#fff", fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 12, padding: "8px 16px", flexWrap: "wrap" }}>
          <span>Your {planInfo.source === "trial" ? "free trial" : "free access"} ends in {accessDaysLeft} day{accessDaysLeft === 1 ? "" : "s"}.</span>
          <button type="button" onClick={() => navigate("/library/subscription")} style={{ background: "#FF6B4A", color: "#fff", border: "none", borderRadius: 999, padding: "4px 14px", fontWeight: 700, cursor: "pointer" }}>See plans</button>
          <button type="button" aria-label="Dismiss" onClick={() => { setEndingBarHidden(true); try { sessionStorage.setItem("sentenco-ending-bar-hidden", "1"); } catch { /* ignore */ } }} style={{ background: "none", border: "none", color: "#fff", fontSize: 18, cursor: "pointer", lineHeight: 1 }}>&times;</button>
        </div>
      )}
      {authMode && <AuthForm mode={authMode} onClose={() => setAuthMode(null)} />}
    </>
  );
}
