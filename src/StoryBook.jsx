import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import ImagePlaceholder from "./slides/ImagePlaceholder";
import defaultBook from "./storybookData";

// Page count per chapter varies by book -- Kids stories use 3 Build-a-Sentence
// items, Teens/Adults use 5 -- so the page list is derived from each chapter's
// actual buildSentence length rather than a fixed constant. The chapter's
// picture (or the book cover) now lives in the colour block beside every
// page, so there is no separate intro page any more.
function getPageTypes(chapter) {
  const types = ["story", "questions", "truefalse"];
  chapter.buildSentence.forEach((_, i) => types.push(`build${i}`));
  types.push("mysentence");
  return types;
}
const SIZES = [1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4];
const PAGE_LABELS = {
  story: "Story",
  questions: "Questions",
  truefalse: "True or False",
  mysentence: "My Sentence",
};
// Each chapter gets its own colour block: [block, ring]. Repeats after five.
const CHAPTER_COLORS = [
  ["#FF5A36", "#FFC93C"],
  ["#2E7BFF", "#7FD4FF"],
  ["#12A66A", "#B8F0A0"],
  ["#8B5CF6", "#FFB4E1"],
  ["#F08A00", "#FFE066"],
];

function getStageLabel(view) {
  if (view === "toc") return "Contents";
  return "";
}

function BookHeader({ stage }) {
  return (
    <div className="sb-book-header">
      <span className="sb-book-brand">
        <span className="sb-book-brand-chip">
          <img src="/logo-sentenco.png" alt="" className="sb-book-brand-logo" />
        </span>
        entenco
      </span>
      {stage && <span className="sb-book-stage">{stage}</span>}
    </div>
  );
}

const Icon = ({ name }) => <span className="ms" aria-hidden="true">{name}</span>;

// Compares by TEXT, not by each tile's original position (its `id`). A word
// that repeats in the sentence (e.g. "his" twice) exists as multiple tiles;
// any one of them is a valid fit for a slot that needs that word, so the
// student is never wrong just because they picked the "other" instance.
function correctPrefixLength(built, words) {
  let i = 0;
  while (i < built.length && built[i].text === words[i]) i++;
  return i;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Splits a story into sentences for Read along, keeping anything inside
// quotes together ("Good choice, Ellie! Milo is a good name!" stays one piece).
// Books use either curly or straight quotes.
function splitSentences(text) {
  const out = [];
  let cur = "";
  let inQ = false;
  const cut = () => { out.push(cur); cur = ""; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const next = text[i + 1] || "";
    cur += c;
    if (c === "“" || (c === '"' && !inQ)) { inQ = true; continue; }
    if (c === "”" || c === '"') {
      inQ = false;
      if (/[.!?]/.test(text[i - 1]) && /^\s+[A-Z“"]/.test(text.slice(i + 1))) cut();
      continue;
    }
    if (!inQ && /[.!?]/.test(c) && !/[.!?”"]/.test(next) && /^(\s|$)/.test(text.slice(i + 1))) cut();
  }
  if (cur.trim()) out.push(cur);
  return out.map((s) => s.trim()).filter(Boolean);
}

// What people say gets a yellow highlight.
function withQuotes(sentence) {
  return sentence.split(/(“[^”]+”|"[^"]+")/g).map((part, i) =>
    /^[“"]/.test(part) && part.length > 2 ? <q key={i}>{part}</q> : part
  );
}

function StoryPage({ chapter }) {
  const sentences = useMemo(() => splitSentences(chapter.story), [chapter.story]);
  const [lit, setLit] = useState(-1);
  const step = () => setLit((n) => (n + 1 >= sentences.length ? -1 : n + 1));

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== " " || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.("input, textarea, button, [contenteditable]")) return;
      e.preventDefault();
      setLit((n) => (n + 1 >= sentences.length ? -1 : n + 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sentences.length]);

  useEffect(() => {
    if (lit >= 0) document.querySelector(`.sbb-sn[data-i="${lit}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [lit]);

  return (
    <>
      <h1 className="sbb-h1">{chapter.title}</h1>
      <p className="sbb-story">
        {sentences.map((s, i) => (
          <span key={i} data-i={i} className={`sbb-sn ${i === lit ? "is-on" : ""}`} onClick={() => setLit(i === lit ? -1 : i)}>
            {withQuotes(s)}{" "}
          </span>
        ))}
      </p>
      <div className="sbb-rl">
        <button type="button" className={`sbb-act ${lit >= 0 ? "is-on" : ""}`} onClick={step}>
          <Icon name="highlight" />Read along
        </button>
        <small>or press the space bar to light up the next sentence</small>
      </div>
    </>
  );
}

// Questions are plain strings in some books -- support an optional
// { text, answer } shape too; Show answer only appears when there is one.
function QuestionsPage({ chapter }) {
  const [revealed, setRevealed] = useState(() => new Set());
  const items = chapter.questions.map((q) => (typeof q === "string" ? { text: q } : q));
  const withAnswers = items.map((q, i) => (q.answer ? i : -1)).filter((i) => i >= 0);
  const allOpen = withAnswers.length > 0 && withAnswers.every((i) => revealed.has(i));

  function toggle(i) {
    setRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  return (
    <>
      <h1 className="sbb-h1">Talk about it!</h1>
      {withAnswers.length > 0 && (
        <div className="sbb-qtools">
          <button type="button" className="sbb-act" onClick={() => setRevealed(allOpen ? new Set() : new Set(withAnswers))}>
            <Icon name="visibility" />{allOpen ? "Hide all answers" : "Show all answers"}
          </button>
        </div>
      )}
      <div className="sbb-qs">
        {items.map((q, i) => (
          <div key={i} className="sbb-q">
            <span className="sbb-q-n">{i + 1}</span>
            <p className="sbb-q-t">{q.text}</p>
            {q.answer && (
              <button type="button" className="sbb-q-btn" onClick={() => toggle(i)}>
                {revealed.has(i) ? "Hide" : "Show answer"}
              </button>
            )}
            {q.answer && revealed.has(i) && <div className="sbb-q-a">{q.answer}</div>}
          </div>
        ))}
      </div>
    </>
  );
}

function TrueFalsePage({ chapter }) {
  const [picks, setPicks] = useState({});
  const answered = Object.keys(picks).length;
  const right = chapter.trueFalse.filter((t, i) => picks[i] === t.answer).length;

  return (
    <>
      <h1 className="sbb-h1">True or False?</h1>
      <div className="sbb-tf">
        {chapter.trueFalse.map((item, i) => {
          const picked = picks[i];
          const state = picked === undefined ? "" : picked === item.answer ? "is-ok" : "is-no";
          return (
            <div key={i} className={`sbb-tfi ${state}`}>
              <p className="sbb-tfi-t">{item.text}</p>
              <div className="sbb-tfi-b">
                {[true, false].map((v) => (
                  <button key={String(v)} type="button" className={picked === v ? "is-picked" : ""} onClick={() => setPicks((p) => ({ ...p, [i]: v }))}>
                    {v ? "True" : "False"}
                  </button>
                ))}
              </div>
              {state && <div className="sbb-tfi-fb">{state === "is-ok" ? "Yes! That's right." : "Not quite. Try again!"}</div>}
            </div>
          );
        })}
      </div>
      {answered === chapter.trueFalse.length && (
        <div className="sbb-score">{right} of {chapter.trueFalse.length} right</div>
      )}
    </>
  );
}

function BuildSentencePage({ chapter, index, onNext }) {
  const sentence = chapter.buildSentence[index];
  const words = useMemo(() => sentence.target.split(" "), [sentence]);

  const [tray, setTray] = useState(() => shuffle(words.map((text, i) => ({ text, id: i }))));
  const [built, setBuilt] = useState([]);
  const [copied, setCopied] = useState(false);
  const [hintedId, setHintedId] = useState(null);
  // popup: { kind: "hint", word } | { kind: "check", correct: true }
  //       | { kind: "check", correct: false, correctText, keptBuilt, wrongTail }
  const [popup, setPopup] = useState(null);
  const [solved, setSolved] = useState(false);

  const correctLen = correctPrefixLength(built, words);
  const isComplete = built.length === words.length && correctLen === words.length;
  const isWrong = popup?.kind === "check" && !popup.correct && popup.wrongTail.length > 0;

  async function copySentence() {
    try {
      await navigator.clipboard.writeText(built.map((w) => w.text).join(" "));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable -- teacher can select and copy by hand
    }
  }

  function tapTray(word) {
    setTray((prev) => prev.filter((w) => w.id !== word.id));
    setBuilt((prev) => [...prev, word]);
    if (hintedId === word.id) setHintedId(null);
  }

  function tapBuilt(word) {
    setBuilt((prev) => prev.filter((w) => w.id !== word.id));
    setTray((prev) => [...prev, word]);
    setSolved(false);
  }

  function reset() {
    setTray(shuffle(words.map((text, i) => ({ text, id: i }))));
    setBuilt([]);
    setHintedId(null);
    setPopup(null);
    setSolved(false);
  }

  // Hint trims off anything built out of order, then says which word comes
  // next -- the student still finds and taps it themselves.
  function giveHint() {
    if (correctLen >= words.length) return;
    const wrongTail = built.slice(correctLen);
    const keptBuilt = built.slice(0, correctLen);
    const nextWord = words[correctLen];
    const hintTile = wrongTail.find((w) => w.text === nextWord) || tray.find((w) => w.text === nextWord);
    if (!hintTile) return;
    setBuilt(keptBuilt);
    setTray((prev) => {
      const withoutHintTile = prev.filter((w) => w.id !== hintTile.id);
      const returningWrong = wrongTail.filter((w) => w.id !== hintTile.id);
      return [...withoutHintTile, ...returningWrong, hintTile];
    });
    setHintedId(hintTile.id);
    setPopup({ kind: "hint", word: hintTile.text });
  }

  // The wrong tail is only removed once the popup is closed, so the
  // student sees the popup as the moment the mistake gets cleared.
  function handleCheck() {
    if (isComplete) {
      setPopup({ kind: "check", correct: true });
      setSolved(true);
      return;
    }
    const keptBuilt = built.slice(0, correctLen);
    const wrongTail = built.slice(correctLen);
    setPopup({ kind: "check", correct: false, correctText: keptBuilt.map((w) => w.text).join(" "), keptBuilt, wrongTail });
  }

  function closePopup() {
    if (popup?.kind === "check" && !popup.correct) {
      setBuilt(popup.keptBuilt);
      setTray((prev) => [...prev, ...popup.wrongTail]);
    }
    setPopup(null);
  }

  return (
    <>
      <h1 className="sbb-h1">Build the sentence</h1>
      <p className="sbb-sub">Tap the words in the right order.</p>
      <div className={`sbb-slot ${solved && isComplete ? "is-ok" : ""} ${isWrong ? "is-no" : ""}`}>
        {built.length === 0 && <span className="sbb-slot-ph">Your sentence goes here</span>}
        {built.map((w) => (
          <button type="button" key={w.id} className="sbb-w is-built" onClick={() => tapBuilt(w)}>{w.text}</button>
        ))}
        <button type="button" className="sbb-copy" disabled={built.length === 0} onClick={copySentence} title="Copy sentence" aria-label="Copy sentence">
          <Icon name={copied ? "check" : "content_copy"} />
        </button>
      </div>
      <div className="sbb-bank">
        {tray.map((w) => (
          <button type="button" key={w.id} className={`sbb-w ${w.id === hintedId ? "is-hinted" : ""}`} onClick={() => tapTray(w)}>{w.text}</button>
        ))}
      </div>
      <div className="sbb-acts">
        <button type="button" className="sbb-act is-main" onClick={handleCheck}><Icon name="check" />Check</button>
        <button type="button" className="sbb-act" disabled={correctLen >= words.length} onClick={giveHint}><Icon name="lightbulb" />Hint</button>
        <button type="button" className="sbb-act" disabled={built.length === 0} onClick={reset}><Icon name="restart_alt" />Start again</button>
        {solved && isComplete && onNext && (
          <button type="button" className="sbb-act is-go" onClick={onNext}>{index + 1 < chapter.buildSentence.length ? "Next sentence" : "Next"}<Icon name="arrow_forward" /></button>
        )}
      </div>

      {popup && (
        <div className="sbb-pop" onClick={closePopup}>
          <div className="sbb-pop-card" onClick={(e) => e.stopPropagation()}>
            {popup.kind === "hint" && (
              <>
                <span className="sbb-pop-ic is-hint"><Icon name="lightbulb" /></span>
                <h4>Hint</h4>
                <p>The next word is:</p>
                <span className="sbb-pop-word">{popup.word}</span>
              </>
            )}
            {popup.kind === "check" && popup.correct && (
              <>
                <span className="sbb-pop-ic is-ok"><Icon name="check" /></span>
                <h4>Great job!</h4>
                <p>That's the sentence exactly right.</p>
              </>
            )}
            {popup.kind === "check" && !popup.correct && (
              <>
                <span className="sbb-pop-ic is-no"><Icon name="close" /></span>
                <h4>Almost!</h4>
                <p>
                  {popup.correctText
                    ? <>This much is right:<br /><span className="sbb-pop-word">{popup.correctText}</span></>
                    : "You haven't placed any words yet."}
                </p>
              </>
            )}
            <button type="button" className="sbb-act is-main" onClick={closePopup}>OK</button>
          </div>
        </div>
      )}
    </>
  );
}

function MySentencePage({ chapter, nextTitle }) {
  const [value, setValue] = useState("");
  const [copied, setCopied] = useState(false);
  const [showEx, setShowEx] = useState(false);

  async function copySentence() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable -- teacher can select and copy by hand
    }
  }

  return (
    <>
      <h1 className="sbb-h1">My Sentence</h1>
      <p className="sbb-prompt">{chapter.mySentencePrompt}</p>
      <textarea className="sbb-ta" placeholder="Write your sentence here..." value={value} onChange={(e) => setValue(e.target.value)} rows={3} />
      <div className="sbb-acts">
        {chapter.mySentenceExample && (
          <button type="button" className="sbb-act" onClick={() => setShowEx((v) => !v)}>
            <Icon name="lightbulb" />{showEx ? "Hide example" : "Show an example"}
          </button>
        )}
        <button type="button" className="sbb-act" disabled={!value.trim()} onClick={copySentence}>
          <Icon name={copied ? "check" : "content_copy"} />{copied ? "Copied" : "Copy sentence"}
        </button>
      </div>
      {showEx && <div className="sbb-ex">{chapter.mySentenceExample}</div>}
      <div className="sbb-done">
        <Icon name="emoji_events" />
        <span>You finished Chapter {chapter.number}!{nextTitle ? ` Next up: ${nextTitle}` : ""}</span>
      </div>
    </>
  );
}

export default function StoryBook({ book = defaultBook }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const CHAPTERS = book.chapters;

  // Restore whichever chapter/page a refresh finds in the URL, instead of
  // always bouncing back to the cover -- see the sync effect below.
  const [view, setView] = useState(() => {
    const v = searchParams.get("view");
    return v === "toc" || v === "chapter" ? v : "cover";
  }); // cover | toc | chapter
  const [chapterIdx, setChapterIdx] = useState(() => {
    const n = Number(searchParams.get("ch"));
    return Number.isInteger(n) && n >= 0 && n < CHAPTERS.length ? n : 0;
  });
  const [pageIdx, setPageIdx] = useState(() => {
    const n = Number(searchParams.get("pg"));
    return Number.isInteger(n) && n >= 0 ? n : 0;
  });
  const [bigPic, setBigPic] = useState(false);
  const [isFull, setIsFull] = useState(false);

  // Text size for the chapter pages: from normal up to 4 times as big, with
  // the A buttons or the - + 0 keys. Big pages scroll. Remembered on this computer.
  const [size, setSize] = useState(() => {
    try { const v = Number(localStorage.getItem("sb-text-size")); return SIZES.includes(v) ? v : 1; } catch { return 1; }
  });
  const bump = (d) => setSize((v) => {
    const n = d === 0 ? 1 : SIZES[Math.max(0, Math.min(SIZES.length - 1, SIZES.indexOf(v) + d))];
    try { localStorage.setItem("sb-text-size", String(n)); } catch { /* private window */ }
    return n;
  });

  const chapter = CHAPTERS[chapterIdx];
  const pageTypes = useMemo(() => getPageTypes(chapter), [chapter]);
  const safePage = Math.min(pageIdx, pageTypes.length - 1);
  const pageType = pageTypes[safePage];
  const totalPages = pageTypes.length;
  const isFirstPage = chapterIdx === 0 && safePage === 0;
  const isLastPage = chapterIdx === CHAPTERS.length - 1 && safePage === totalPages - 1;
  const [blockColor, ringColor] = CHAPTER_COLORS[chapterIdx % CHAPTER_COLORS.length];
  const picture = chapter.image || book.coverImage;
  const pictureAspect = chapter.image ? (book.chapterImageAspect || "1 / 1") : "2 / 3";

  // Real book-style page numbers for the Table of Contents.
  const chapterPageCounts = useMemo(() => CHAPTERS.map((c) => getPageTypes(c).length), [CHAPTERS]);
  const chapterStartPage = useMemo(() => {
    const starts = [];
    let running = 1;
    chapterPageCounts.forEach((count) => {
      starts.push(running);
      running += count;
    });
    return starts;
  }, [chapterPageCounts]);

  // Mirror view/chapter/page into the URL so a refresh lands back on the
  // same page instead of resetting to the cover.
  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    next.set("view", view);
    if (view === "chapter") {
      next.set("ch", String(chapterIdx));
      next.set("pg", String(safePage));
    } else {
      next.delete("ch");
      next.delete("pg");
    }
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, chapterIdx, safePage]);

  function openChapter(idx) {
    setChapterIdx(idx);
    setPageIdx(0);
    setView("chapter");
  }

  function goNext() {
    if (safePage < totalPages - 1) {
      setPageIdx(safePage + 1);
    } else if (chapterIdx < CHAPTERS.length - 1) {
      setChapterIdx((c) => c + 1);
      setPageIdx(0);
    }
  }

  function goPrev() {
    if (safePage > 0) {
      setPageIdx(safePage - 1);
    } else if (chapterIdx > 0) {
      setChapterIdx((c) => c - 1);
      setPageIdx(getPageTypes(CHAPTERS[chapterIdx - 1]).length - 1);
    }
  }

  // Keys on the chapter pages: arrows turn pages, + - 0 change the text size, Esc closes the big picture.
  useEffect(() => {
    if (view !== "chapter") return undefined;
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.("input, textarea, [contenteditable]")) return;
      if (e.key === "Escape") { setBigPic(false); return; }
      if (e.key === "ArrowRight") { e.preventDefault(); goNext(); return; }
      if (e.key === "ArrowLeft") { e.preventDefault(); goPrev(); return; }
      const d = { "+": 1, "=": 1, "-": -1, "_": -1, "0": 0 }[e.key];
      if (d !== undefined) { e.preventDefault(); bump(d); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const onFs = () => setIsFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);
  async function toggleFull() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { /* full screen not allowed here */ }
  }

  function renderPage() {
    if (pageType === "story") return <StoryPage chapter={chapter} />;
    if (pageType === "questions") return <QuestionsPage chapter={chapter} />;
    if (pageType === "truefalse") return <TrueFalsePage chapter={chapter} />;
    if (pageType === "mysentence") return <MySentencePage chapter={chapter} nextTitle={CHAPTERS[chapterIdx + 1]?.title} />;
    if (pageType.startsWith("build")) {
      return <BuildSentencePage chapter={chapter} index={Number(pageType.slice(5))} onNext={safePage < totalPages - 1 ? goNext : null} />;
    }
    return null;
  }

  if (view === "chapter") {
    const label = pageType.startsWith("build")
      ? `Build-a-Sentence ${Number(pageType.slice(5)) + 1} of ${chapter.buildSentence.length}`
      : PAGE_LABELS[pageType];
    const lastInChapter = safePage === totalPages - 1;
    return (
      <div className="sbb" style={{ "--c": blockColor, "--r": ringColor }}>
        <style>{CSS}</style>
        <aside className="sbb-blk">
          <span className="sbb-ring" />
          <span className="sbb-kick">Chapter</span>
          <span className="sbb-num" key={chapter.number}>{chapter.number}</span>
          <h2 className="sbb-title">{chapter.title}</h2>
          <div className="sbb-dots" aria-label={`Chapter ${chapter.number} of ${CHAPTERS.length}`}>
            {CHAPTERS.map((c, i) => <i key={c.number} className={i === chapterIdx ? "is-on" : i < chapterIdx ? "is-done" : ""} />)}
          </div>
          {picture && (
            <button type="button" className="sbb-pic" style={{ aspectRatio: pictureAspect }} onClick={() => setBigPic(true)} aria-label="Make the picture bigger">
              <img src={picture} alt="" />
              <span className="sbb-pic-zoom"><Icon name="zoom_in" /></span>
            </button>
          )}
        </aside>

        <section className="sbb-main">
          <div className="sbb-hd">
            <button type="button" className="sbb-pill is-book" onClick={() => setView("toc")} title="Contents">
              <Icon name="menu_book" /><span>{book.title}</span>
            </button>
            <span className="sbb-pill is-type">{label}</span>
            <div className="sbb-size" role="group" aria-label="Text size">
              <button type="button" className="is-s" onClick={() => bump(-1)} disabled={size === SIZES[0]} title="Smaller text (-)" aria-label="Smaller text">A</button>
              <button type="button" className="sbb-size-now" onClick={() => bump(0)} title="Back to normal size (0)">{Math.round(size * 100)}%</button>
              <button type="button" className="is-l" onClick={() => bump(1)} disabled={size === SIZES[SIZES.length - 1]} title="Bigger text (+)" aria-label="Bigger text">A</button>
            </div>
            <button type="button" className="sbb-fs" onClick={toggleFull} title="Full screen" aria-label="Full screen">
              <Icon name={isFull ? "fullscreen_exit" : "fullscreen"} />
            </button>
          </div>

          <div className="sbb-page">
            <div className="sbb-inner" key={`${chapterIdx}-${safePage}`} style={size > 1 ? { zoom: size } : undefined}>
              {renderPage()}
            </div>
          </div>

          <div className="sbb-ft">
            <button type="button" className="sbb-nav" onClick={goPrev} disabled={isFirstPage}>
              <Icon name="arrow_back" />Back
            </button>
            <div className="sbb-steps">
              {pageTypes.map((t, i) => (
                <button key={t} type="button" aria-label={`Page ${i + 1}`} className={i === safePage ? "is-on" : i < safePage ? "is-seen" : ""} onClick={() => setPageIdx(i)} />
              ))}
            </div>
            <span className="sbb-cnt">{safePage + 1} / {totalPages}</span>
            <button type="button" className="sbb-nav is-go" onClick={goNext} disabled={isLastPage}>
              {lastInChapter && !isLastPage ? "Next chapter" : "Next"}<Icon name="arrow_forward" />
            </button>
          </div>
        </section>

        {bigPic && picture && (
          <div className="sbb-big" onClick={() => setBigPic(false)}>
            <img src={picture} alt="" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="sb-shell">
      <style>{CSS}</style>
      <header className="sb-topbar">
        <button type="button" className="sb-nav-back" onClick={() => navigate("/library")} title="Back to Library">
          ‹ Library
        </button>
        <button type="button" className="sb-topbar-title" onClick={() => setView("cover")}>
          {book.title}
        </button>
        <button type="button" className="sb-toc-link" onClick={() => setView("toc")}>
          Contents
        </button>
      </header>

      <div className="sb-stage">
        {view === "cover" && (
          <button
            type="button"
            className="sb-cover-card"
            onClick={() => setView("toc")}
          >
            {book.coverImage ? (
              <img className="sb-cover-card-img" src={book.coverImage} alt={book.title} />
            ) : (
              <div className="sb-cover-card-ph">
                <ImagePlaceholder note={book.coverImageNote} />
              </div>
            )}
            <div className="sb-cover-card-scrim" />
            <h1 className="sb-cover-card-title">{book.title}</h1>
          </button>
        )}

        {view === "toc" && (
          <div className="sb-book sb-toc">
            <BookHeader stage={getStageLabel("toc")} />
            <h2 className="sb-toc-heading">Table of Contents</h2>
            <ol className="sb-toc-list">
              {CHAPTERS.map((c) => {
                const idx = c.number - 1;
                return (
                  <li key={c.number} className="sb-toc-item">
                    <button type="button" className="sb-toc-btn" onClick={() => openChapter(idx)}>
                      <span className="sb-toc-num">{c.number}</span>
                      <span className="sb-toc-title">{c.title}</span>
                      <span className="sb-toc-page">Page {chapterStartPage[idx]}</span>
                      <span className="sb-toc-arrow">→</span>
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="sb-toc-footer">{book.title}</div>
          </div>
        )}
      </div>
    </div>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Andika:wght@400;700&family=Fredoka:wght@500;600;700&family=Nunito:wght@600;700;800;900&family=Quicksand:wght@500;600;700&display=swap');
@import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,600,1,0&icon_names=arrow_back,arrow_forward,check,close,content_copy,emoji_events,fullscreen,fullscreen_exit,highlight,lightbulb,menu_book,restart_alt,visibility,zoom_in&display=block');

.sb-shell {
  width: 100%;
  min-height: 100vh;
  background: radial-gradient(circle at 10% 0%, #FFF3D6 0%, #FFEFEA 45%, #F4F0FF 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  box-sizing: border-box;
}
.sb-shell * { box-sizing: border-box; }

.sb-topbar {
  width: 100%;
  max-width: 900px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22px 24px 0;
}
.sb-nav-back {
  flex-shrink: 0;
  font-family: 'Quicksand', sans-serif;
  font-weight: 700;
  font-size: 14px;
  color: #7C8598;
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
}
.sb-nav-back:hover { color: #1B2A4A; }
.sb-toc-link {
  font-family: 'Quicksand', sans-serif;
  font-weight: 700;
  font-size: 13.5px;
  color: #1B2A4A;
  background: #fff;
  border: 1px solid #EAE6DC;
  border-radius: 999px;
  padding: 8px 16px;
  cursor: pointer;
}
.sb-toc-link { background: #D85A30; color: #fff; border-color: #D85A30; }
.sb-topbar-title {
  background: none;
  border: none;
  font-family: 'Fredoka', sans-serif;
  font-weight: 700;
  font-size: 15px;
  color: #1B2A4A;
  text-align: center;
  flex: 1;
  padding: 0 16px;
  cursor: pointer;
}
.sb-topbar-title:hover { text-decoration: underline; }

.sb-stage {
  flex: 1;
  width: 100%;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 36px 24px 60px;
}

/* ── Book card header: brand on the left, current page/stage on the
   right. First thing inside the card so the Sentenco identity travels
   with the book rather than living in the outer topbar. ── */
.sb-book-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin: -30px -36px 18px;
  padding: 16px 36px;
  background: #1B2A4A;
  flex-shrink: 0;
}
.sb-book-brand {
  display: flex;
  align-items: center;
  gap: 3px;
  flex-shrink: 0;
  font-family: 'Fredoka', sans-serif;
  font-weight: 700;
  font-size: 16px;
  color: #fff;
}
.sb-book-brand-chip {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 1px 3px rgba(0,0,0,0.2);
  flex-shrink: 0;
}
.sb-book-brand-logo { height: 15px; width: auto; display: block; }
.sb-book-stage {
  font-family: 'Quicksand', sans-serif;
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgba(255,255,255,0.6);
  white-space: nowrap;
}

/* Landscape book card -- every page (cover, contents, chapter pages)
   shares this exact size so the book never resizes as you flip through it,
   and is tall enough that a chapter's content fits without scrolling
   (overflow is hidden, not auto -- content is sized to fit, not clipped
   away, see the page-type rules below). */
.sb-book {
  width: 860px;
  max-width: 100%;
  height: 820px;
  background: #FFFDF7;
  border-radius: 18px;
  border: 3px solid #1B2A4A;
  box-shadow: 0 20px 50px rgba(0,0,0,0.2);
  display: flex;
  flex-direction: column;
  padding: 30px 36px;
  overflow: hidden;
  animation: sb-page-in 0.28s ease;
}
@keyframes sb-page-in {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* ── Cover: its own portrait book jacket, separate from the landscape
   .sb-book frame used by Contents/chapter pages -- full-bleed art with the
   title stamped over a bottom scrim, like printed cover type, rather than
   sitting beside the art. Sized to the art's native 2:3 ratio so the whole
   illustration shows, nothing cropped. ── */
.sb-cover-card {
  position: relative;
  width: 440px;
  max-width: 100%;
  aspect-ratio: 2 / 3;
  border-radius: 18px;
  border: 3px solid #1B2A4A;
  box-shadow: 0 20px 50px rgba(0,0,0,0.2);
  overflow: hidden;
  padding: 0;
  background: #FFFDF7;
  display: block;
  cursor: pointer;
  font: inherit;
  transition: transform 0.12s ease, box-shadow 0.12s ease;
  animation: sb-page-in 0.28s ease;
}
.sb-cover-card:hover { transform: translateY(-2px); box-shadow: 0 26px 56px rgba(0,0,0,0.24); }
.sb-cover-card-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; display: block; }
.sb-cover-card-ph { position: absolute; inset: 0; }
.sb-cover-card-scrim {
  position: absolute;
  left: 0; right: 0; bottom: 0;
  height: 42%;
  background: linear-gradient(to top, rgba(14,18,32,0.88) 0%, rgba(14,18,32,0.5) 55%, rgba(14,18,32,0) 100%);
}
.sb-cover-card-title {
  position: absolute;
  left: 26px;
  right: 26px;
  bottom: 26px;
  font-family: 'Fredoka', sans-serif;
  font-weight: 700;
  font-size: 36px;
  line-height: 1.2;
  color: #fff;
  text-shadow: 0 2px 12px rgba(0,0,0,0.4);
  margin: 0;
  text-align: left;
}

/* ── Table of contents ── */
.sb-toc-heading {
  font-family: 'Fredoka', sans-serif;
  font-weight: 700;
  font-size: 22px;
  color: #1B2A4A;
  margin: 0 0 10px;
}
.sb-toc-list { flex: 1; min-height: 0; overflow: hidden; list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.sb-toc-footer {
  flex-shrink: 0;
  margin: 18px -36px -30px;
  padding: 14px 36px;
  background: #1B2A4A;
  color: rgba(255,255,255,0.6);
  text-align: center;
  font-family: 'Quicksand', sans-serif;
  font-weight: 700;
  font-size: 11px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.sb-toc-btn {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  background: #FAF7EF;
  border: none;
  border-radius: 10px;
  padding: 8px 13px;
  cursor: pointer;
  text-align: left;
  transition: background 0.12s ease, transform 0.12s ease;
}
.sb-toc-btn:hover { background: #FAECE7; transform: translateX(2px); }
.sb-toc-num {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: #D85A30;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Fredoka', sans-serif;
  font-weight: 700;
  font-size: 11.5px;
}
.sb-toc-title {
  flex: 1;
  font-family: 'Quicksand', sans-serif;
  font-weight: 700;
  font-size: 14px;
  color: #1B2A4A;
}
.sb-toc-page {
  flex-shrink: 0;
  font-family: 'Quicksand', sans-serif;
  font-weight: 600;
  font-size: 13px;
  color: #94A0B8;
}
.sb-toc-arrow { color: #D85A30; font-weight: 700; }

@media (max-width: 520px) {
  .sb-book { padding: 22px 18px; }
  .sb-book-header { margin: -22px -18px 14px; padding: 12px 18px; }
  .sb-toc-footer { margin: 18px -18px -22px; padding: 12px 18px; }
}

/* ══ Chapter pages: Big Blocks ══
   A colour block on the left (chapter number, title, chapter dots, the
   chapter picture or the book cover) and the page on clean white. Each
   chapter has its own block colour. Under 820px wide the block becomes a
   short band across the top so half a screen still reads well. */
.sbb {
  height: 100vh;
  height: 100dvh;
  display: grid;
  grid-template-columns: clamp(260px, 26vw, 360px) minmax(0, 1fr);
  background: #fff;
  color: #111;
  font-family: 'Nunito', sans-serif;
}
.sbb * { box-sizing: border-box; }
.sbb :where(button) { font: inherit; border: 0; background: none; color: inherit; cursor: pointer; padding: 0; margin: 0; }
.sbb button:focus-visible { outline: 3px solid #2E7BFF; outline-offset: 3px; }
.sbb .ms { font-family: 'Material Symbols Rounded'; font-weight: normal; font-style: normal; font-size: 24px; line-height: 1; display: inline-block; white-space: nowrap; direction: ltr; -webkit-font-smoothing: antialiased; font-variation-settings: 'FILL' 1, 'wght' 600; }

.sbb-blk { position: relative; overflow: hidden; background: var(--c); color: #fff; padding: 26px; display: flex; flex-direction: column; transition: background 0.35s; }
.sbb-ring { position: absolute; right: -80px; top: -80px; width: 230px; height: 230px; border-radius: 50%; background: var(--r); transition: background 0.35s; }
.sbb-kick { position: relative; font-weight: 900; font-size: 14px; letter-spacing: 0.16em; text-transform: uppercase; opacity: 0.9; }
.sbb-num { position: relative; color: #fff; font-family: 'Fredoka', sans-serif; font-weight: 700; font-size: clamp(150px, 16vw, 230px); line-height: 0.8; letter-spacing: -0.04em; margin-top: 12px; animation: sbb-num-in 0.5s cubic-bezier(0.2, 1.4, 0.4, 1); }
@keyframes sbb-num-in { from { opacity: 0; transform: translateY(30px) scale(0.8); } }
.sbb-title { position: relative; color: #fff; font-family: 'Fredoka', sans-serif; font-weight: 700; font-size: clamp(26px, 2.6vw, 36px); line-height: 1.05; margin: 12px 0 0; }
.sbb-dots { position: relative; display: flex; flex-wrap: wrap; gap: 6px; margin-top: 14px; }
.sbb-dots i { width: 10px; height: 10px; border-radius: 50%; background: rgba(255,255,255,0.4); }
.sbb-dots i.is-done { background: rgba(255,255,255,0.75); }
.sbb-dots i.is-on { width: 26px; border-radius: 9px; background: #fff; }
.sbb-pic { position: relative; display: block; margin: auto auto 0; width: min(100%, 250px); max-height: 46vh; border-radius: 22px; overflow: hidden; border: 6px solid #fff !important; box-shadow: 0 18px 30px rgba(0,0,0,0.22); transform: rotate(-3deg); transition: transform 0.25s; }
.sbb-pic:hover { transform: rotate(0) scale(1.03); }
.sbb-pic img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sbb-pic-zoom { position: absolute; right: 10px; bottom: 10px; width: 40px; height: 40px; border-radius: 50%; background: rgba(255,255,255,0.92); color: #111; display: grid; place-items: center; }

.sbb-main { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.sbb-hd { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 22px clamp(20px, 4vw, 48px) 14px; }
.sbb-pill { display: inline-flex; align-items: center; gap: 6px; border-radius: 999px; padding: 9px 16px; font-weight: 900; font-size: 14px; }
.sbb-pill.is-book { background: #F1F1F1; max-width: 260px; }
.sbb-pill.is-book span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sbb-pill.is-book:hover { background: #E8E8E8; }
.sbb-pill.is-type { background: #2E7BFF; color: #fff; }
.sbb-size { margin-left: auto; display: flex; align-items: center; gap: 6px; }
.sbb-size .is-s, .sbb-size .is-l { width: 50px; height: 50px; border-radius: 50%; background: #111 !important; color: #fff !important; font-family: 'Fredoka', sans-serif !important; font-weight: 700; transition: transform 0.1s; }
.sbb-size .is-s { font-size: 17px !important; }
.sbb-size .is-l { font-size: 27px !important; background: #2E7BFF !important; }
.sbb-size .is-s:active, .sbb-size .is-l:active { transform: scale(0.92); }
.sbb-size button:disabled { opacity: 0.3; cursor: default; }
.sbb-size-now { min-width: 62px; border-radius: 999px !important; padding: 8px 0 !important; font-weight: 900; font-size: 16px; }
.sbb-size-now:hover { background: #F4F4F4 !important; }
.sbb-fs { width: 50px; height: 50px; border-radius: 50%; background: #F1F1F1 !important; display: grid; place-items: center; }
.sbb-fs:hover { background: #E8E8E8 !important; }

.sbb-page { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 6px clamp(20px, 4vw, 48px) 22px; }
.sbb-inner { max-width: 780px; animation: sbb-in 0.28s ease; }
@keyframes sbb-in { from { opacity: 0; transform: translateY(8px); } }
.sbb-h1 { color: #111; font-family: 'Fredoka', sans-serif; font-weight: 700; font-size: 38px; line-height: 1.05; margin: 0 0 16px; }
.sbb-sub { font-weight: 800; color: #777; font-size: 17px; margin: -8px 0 18px; }

.sbb-story { font-family: 'Andika', sans-serif; font-size: 25px; line-height: 1.65; margin: 0; }
.sbb-story q { quotes: none; background: #FFC93C; border-radius: 6px; padding: 0 4px; font-weight: 700; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.sbb-sn { cursor: pointer; border-radius: 6px; transition: background 0.15s; }
.sbb-sn:hover { background: #F1F6FF; }
.sbb-sn.is-on { background: #DCE9FF; box-shadow: 0 0 0 3px #DCE9FF; }
.sbb-rl { margin-top: 18px; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.sbb-rl small { font-weight: 800; color: #999; font-size: 14px; }

.sbb-act { height: 50px; padding: 0 20px !important; border-radius: 999px; background: #F1F1F1 !important; font-weight: 900; font-size: 15px; display: inline-flex; align-items: center; gap: 6px; }
.sbb-act:hover:not(:disabled) { background: #E8E8E8 !important; }
.sbb-act:disabled { opacity: 0.35; cursor: default; }
.sbb-act.is-on { background: #2E7BFF !important; color: #fff !important; }
.sbb-act.is-main { background: #111 !important; color: #fff !important; }
.sbb-act.is-go { background: #2E7BFF !important; color: #fff !important; margin-left: auto; }
.sbb-acts { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-top: 20px; }

.sbb-qtools { display: flex; justify-content: flex-end; margin: -6px 0 12px; }
.sbb-qs { display: grid; gap: 12px; }
.sbb-q { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 6px 14px; align-items: center; padding: 14px 16px; border-radius: 22px; background: #FFE9E3; }
.sbb-q:nth-child(3n+2) { background: #E3EDFF; }
.sbb-q:nth-child(3n+3) { background: #FFF4D1; }
.sbb-q-n { width: 36px; font-family: 'Fredoka', sans-serif; font-weight: 700; font-size: 38px; line-height: 1; }
.sbb-q-t { margin: 0; font-family: 'Andika', sans-serif; font-weight: 700; font-size: 21px; line-height: 1.3; }
.sbb-q-btn { height: 44px; padding: 0 16px !important; border-radius: 999px; background: #111 !important; color: #fff !important; font-weight: 900; font-size: 14px; white-space: nowrap; }
.sbb-q-a { grid-column: 2 / -1; justify-self: start; background: #fff; border-radius: 14px; padding: 8px 14px; font-family: 'Andika', sans-serif; font-size: 20px; animation: sbb-in 0.2s; }

.sbb-tf { display: grid; gap: 12px; }
.sbb-tfi { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px 14px; align-items: center; padding: 14px 16px; border-radius: 22px; background: #F6F6F6; transition: background 0.2s; }
.sbb-tfi.is-ok { background: #DDF7E6; }
.sbb-tfi.is-no { background: #FFE3E0; }
.sbb-tfi-t { margin: 0; font-family: 'Andika', sans-serif; font-weight: 700; font-size: 21px; line-height: 1.3; }
.sbb-tfi-b { display: flex; gap: 8px; }
.sbb-tfi-b button { height: 46px; padding: 0 18px !important; border-radius: 999px; background: #fff !important; border: 3px solid #E5E5E5 !important; font-weight: 900; font-size: 15px; }
.sbb-tfi.is-ok .is-picked { background: #1DB954 !important; border-color: #1DB954 !important; color: #fff !important; }
.sbb-tfi.is-no .is-picked { background: #FF5A36 !important; border-color: #FF5A36 !important; color: #fff !important; }
.sbb-tfi-fb { grid-column: 1 / -1; font-weight: 900; font-size: 15px; }
.sbb-tfi.is-ok .sbb-tfi-fb { color: #12823A; }
.sbb-tfi.is-no .sbb-tfi-fb { color: #C2361A; }
.sbb-score { margin-top: 16px; font-family: 'Fredoka', sans-serif; font-weight: 700; font-size: 22px; }

.sbb-slot { position: relative; min-height: 78px; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; padding: 12px 56px 12px 12px; border-radius: 22px; border: 3px dashed #D5D5D5; transition: border-color 0.2s, background 0.2s; }
.sbb-slot.is-ok { border-style: solid; border-color: #1DB954; background: #DDF7E6; }
.sbb-slot.is-no { border-style: solid; border-color: #FF5A36; background: #FFE9E3; animation: sbb-shake 0.35s; }
@keyframes sbb-shake { 25% { transform: translateX(-6px); } 50% { transform: translateX(6px); } 75% { transform: translateX(-3px); } }
.sbb-slot-ph { padding-left: 6px; color: #AAA; font-weight: 800; font-size: 16px; }
.sbb-copy { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; color: #999 !important; }
.sbb-copy:hover:not(:disabled) { background: rgba(0,0,0,0.06) !important; color: #111 !important; }
.sbb-copy:disabled { opacity: 0.3; cursor: default; }
.sbb-copy .ms { font-size: 20px; }
.sbb-bank { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; min-height: 52px; }
.sbb-w { height: 52px; padding: 0 18px !important; border-radius: 16px; background: #fff !important; border: 3px solid #111 !important; box-shadow: 0 4px 0 #111; font-family: 'Andika', sans-serif !important; font-weight: 700; font-size: 21px; transition: transform 0.1s; }
.sbb-w:active { transform: translateY(3px); box-shadow: 0 1px 0 #111; }
.sbb-w.is-built { background: #2E7BFF !important; border-color: #2E7BFF !important; color: #fff !important; box-shadow: 0 4px 0 #1A5ED6; }
.sbb-w.is-hinted { background: #FFF1B8 !important; animation: sbb-hint 1.2s ease-in-out infinite; }
@keyframes sbb-hint { 50% { transform: translateY(-4px); } }
@media (prefers-reduced-motion: reduce) { .sbb-w.is-hinted, .sbb-slot.is-no, .sbb-num { animation: none; } }

.sbb-pop { position: fixed; inset: 0; z-index: 40; display: grid; place-items: center; padding: 20px; background: rgba(17,17,17,0.45); animation: sbb-fade 0.15s; }
@keyframes sbb-fade { from { opacity: 0; } }
.sbb-pop-card { width: min(380px, 100%); background: #fff; border-radius: 28px; padding: 26px 24px 22px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.sbb-pop-card h4 { margin: 4px 0 0; font-family: 'Fredoka', sans-serif; font-weight: 700; font-size: 26px; }
.sbb-pop-card p { margin: 0; font-weight: 700; font-size: 16px; color: #555; line-height: 1.5; }
.sbb-pop-card .sbb-act { margin-top: 10px; min-width: 120px; justify-content: center; }
.sbb-pop-ic { width: 60px; height: 60px; border-radius: 50%; display: grid; place-items: center; color: #fff; }
.sbb-pop-ic .ms { font-size: 34px; }
.sbb-pop-ic.is-hint { background: #FFC93C; color: #111; }
.sbb-pop-ic.is-ok { background: #1DB954; }
.sbb-pop-ic.is-no { background: #FF5A36; }
.sbb-pop-word { display: inline-block; margin-top: 6px; font-family: 'Andika', sans-serif; font-weight: 700; font-size: 24px; color: #111; }

.sbb-prompt { margin: 0 0 14px; font-family: 'Andika', sans-serif; font-weight: 700; font-size: 22px; line-height: 1.4; }
.sbb-ta { width: 100%; min-height: 130px; padding: 16px 18px; border-radius: 22px; border: 3px solid #111; font-family: 'Andika', sans-serif; font-size: 21px; line-height: 1.5; resize: vertical; background: #fff; color: #111; }
.sbb-ta:focus { outline: none; border-color: #2E7BFF; box-shadow: 0 0 0 4px #DCE9FF; }
.sbb-ex { margin-top: 14px; padding: 12px 16px; border-radius: 18px; background: #FFF4D1; font-family: 'Andika', sans-serif; font-size: 20px; }
.sbb-done { margin-top: 22px; display: flex; align-items: center; gap: 14px; padding: 18px 20px; border-radius: 24px; background: #111; color: #fff; font-family: 'Fredoka', sans-serif; font-weight: 600; font-size: 20px; }
.sbb-done .ms { font-size: 36px; color: #FFC93C; }

.sbb-ft { display: flex; align-items: center; gap: 12px; padding: 14px clamp(20px, 4vw, 48px) 20px; border-top: 2px solid #F1F1F1; }
.sbb-nav { height: 58px; padding: 0 24px !important; border-radius: 999px; background: #F1F1F1 !important; font-weight: 900; font-size: 18px; display: inline-flex; align-items: center; gap: 8px; transition: transform 0.1s; }
.sbb-nav:active:not(:disabled) { transform: scale(0.96); }
.sbb-nav:disabled { opacity: 0.35; cursor: default; }
.sbb-nav.is-go { margin-left: auto; background: #2E7BFF !important; color: #fff !important; }
.sbb-steps { flex: 1; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; justify-content: center; }
.sbb-steps button { width: 28px; height: 12px; border-radius: 9px; background: #E6E6E6 !important; transition: background 0.2s, width 0.2s; }
.sbb-steps button.is-seen { background: #BDBDBD !important; }
.sbb-steps button.is-on { width: 44px; background: var(--c) !important; }
.sbb-cnt { font-family: 'Fredoka', sans-serif; font-weight: 700; font-size: 18px; white-space: nowrap; }

.sbb-big { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 20px; background: rgba(17,17,17,0.6); cursor: zoom-out; animation: sbb-fade 0.15s; }
.sbb-big img { max-width: min(900px, 92vw); max-height: 88vh; border-radius: 26px; border: 8px solid #fff; display: block; }

@media (max-width: 820px) {
  .sbb { grid-template-columns: 1fr; grid-template-rows: auto minmax(0, 1fr); }
  .sbb-blk { flex-direction: row; align-items: center; gap: 14px; padding: 14px 18px; }
  .sbb-kick, .sbb-dots, .sbb-pic-zoom, .sbb-fs { display: none !important; }
  .sbb-num { font-size: 84px; margin: 0; }
  .sbb-title { flex: 1; font-size: 24px; margin: 0; }
  .sbb-pic { flex: none; width: 78px; max-height: none; margin: 0; border-width: 4px !important; border-radius: 14px; }
  .sbb-ring { width: 150px; height: 150px; right: -60px; top: -60px; }
  .sbb-hd { padding: 12px 18px 8px; }
  .sbb-page { padding: 4px 18px 14px; }
  .sbb-ft { padding: 10px 18px 14px; }
  .sbb-pill.is-book span:last-child, .sbb-steps { display: none; }
  .sbb-nav { height: 52px; padding: 0 18px !important; }
  .sbb-h1 { font-size: 30px; }
}
`;
