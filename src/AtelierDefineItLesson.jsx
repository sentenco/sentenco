import { useState } from "react";
import { AtelierPlayer, Cover, Page, Timer, Reveals, Mirror } from "./atelierKit.jsx";
import { lower } from "./atelierText.js";

// The Atelier, Lesson 1: Define It (for Omri, B2+ to C1, 25 minutes).
// He explains one technique cold, studies a model lecture, sharpens definitions and metaphors, plans his own
// lecture, gives it to a surprise audience, then compares both tries. The print of the technique he picks
// follows him to his own pages.

const TECHNIQUES = [["Pleating", "pl"], ["Embroidery", "do"], ["The bias cut", "bi"], ["Filigree", "la"], ["Natural dyeing", "dy"], ["Lost-wax casting", "ri"]];
const OWN_PRINT = "ch";

const PARTS = [
  ["hook", "Hook", "What if I told you that...", "Opens with a question or a surprise."],
  ["definition", "Definition", "... is a technique in which...", "Says exactly what it is."],
  ["metaphor", "Metaphor", "I like to think of it as...", "Compares it to something everyone knows."],
  ["why", "Why it matters", "That is why it matters. Without it...", "Gives students a reason to care."],
];
const LECTURE = [
  "What if I told you that some of the finest dresses in the world began without a drawing? They began with draping. ",
  "Draping is a technique in which the designer pins and folds fabric directly on a dress form, which is simply a mannequin with the measurements of a real body. ",
  "I like to think of it as sculpture in cloth. A sculptor asks the stone what it can become; a designer asks the fabric. ",
  "That is why draping matters. On paper, we decide what the fabric should do. On the form, the fabric tells us what it can do.",
];
const WEAK = [
  ["The bias cut is when you cut the fabric diagonally.", "The bias cut is a technique in which fabric is cut diagonally across the weave, which allows it to stretch and follow the body.", "bi"],
  ["Filigree is thin metal wires.", "Filigree is a jewelry technique in which fine metal wires are twisted and soldered into patterns as delicate as lace.", "la"],
];
const METAPHORS = [["Pleats are...", "origami you can wear.", "pl"], ["Embroidery is...", "handwriting in thread.", "do"], ["A lining is...", "the secret a jacket keeps.", "pi"]];
const AUDIENCE = [
  ["A bored first-year student", "They keep looking at their phone. Earn their attention.", "st", ["Will this be on the exam?", "Okay, but why should I care about this today?"]],
  ["A curious ten-year-old", "They love stories and know no technical words.", "do", ["But why do they do it like that?", "Could I make one at home?"]],
  ["A tough fashion critic", "They have seen everything and hate empty, pretty words.", "pi", ["Isn't this just decoration?", "Who does this badly, and what goes wrong?"]],
  ["A rich client", "They want to know what they are paying for.", "la", ["Why does it cost so much more?", "How would I know if it was done well?"]],
  ["An engineering professor", "They are very logical and have never thought about fashion.", "gr", ["What problem does this technique solve?", "Couldn't a machine do it better?"]],
];

function Sketch({ S, set, mine }) {
  const [choosing, setChoosing] = useState(!S.topic);
  const [own, setOwn] = useState("");
  const pick = (topic, print) => { set({ topic, print }); setChoosing(false); };
  if (choosing) {
    return (
      <Page>
        <h2>Choose one to explain</h2>
        <div className="tiles">
          {TECHNIQUES.map(([t, p]) => <button key={t} type="button" onClick={() => pick(t, p)}><i className={p} />{t}</button>)}
        </div>
        <form className="row" onSubmit={(e) => { e.preventDefault(); if (own.trim()) pick(own.trim(), OWN_PRINT); }}>
          <input type="text" style={{ flex: 1, width: "auto" }} maxLength={40} value={own} onChange={(e) => setOwn(e.target.value)} placeholder="Or type your own technique" aria-label="Your own technique" />
          <button type="submit" className="btn">Use it</button>
        </form>
      </Page>
    );
  }
  return (
    <Page print={mine} size="big">
      <h2>{S.topic}</h2>
      <p className="sub">Explain it to first-year students on their first day. You have one minute and no time to prepare.</p>
      <Timer seconds={60} />
      <button type="button" className="link end" onClick={() => setChoosing(true)}>Choose another</button>
    </Page>
  );
}

const Read = () => (
  <Page print="st" size="thin">
    <h2>Sculpture in cloth</h2>
    <p className="sub">Read it aloud, as if your students are in front of you.</p>
    <p className="se lec">{LECTURE.join("")}</p>
  </Page>
);

function FindParts() {
  const [on, setOn] = useState(-1);
  return (
    <Page print="pi" size="thin">
      <h2>Find the four parts</h2>
      <p className="sub">{on < 0 ? "Where does each part start? Decide first, then click to check." : PARTS[on][3]}</p>
      <p className="se lec">{LECTURE.map((t, i) => <span key={t} className={i === on ? "hit" : undefined}>{t}</span>)}</p>
      <div className="row">
        {PARTS.map(([k, n], i) => <button key={k} type="button" className="btn" aria-pressed={i === on} onClick={() => setOn(i === on ? -1 : i)}>{n}</button>)}
      </div>
    </Page>
  );
}

const Definitions = () => <Reveals items={WEAK} label="Show a stronger version" hint="Make it stronger. Start with: a technique in which..." />;
const Metaphors = () => <Reveals items={METAPHORS} big size="big" label="Show an example" hint="Compare it to something everyone knows, like Shakespeare: “All the world's a stage.”" />;

const Fitting = ({ S, set, mine }) => (
  <Page print={mine} size="thin">
    <h2>{S.topic ? `Plan your lecture on ${lower(S.topic)}` : "Plan your lecture"}</h2>
    <p className="sub">Write key words only, then try each part on your teacher. Too tight is too much at once. Too loose is too general.</p>
    <div className="four">
      {PARTS.map(([k, n, starter]) => (
        <div key={k}>
          <label>{n}<small>{starter}</small>
            <textarea value={S.notes[k] || ""} onChange={(e) => { const v = e.target.value; set((s) => ({ notes: { ...s.notes, [k]: v } })); }} />
          </label>
          <div className="fit" role="group" aria-label={n}>
            {["Fits", "Too tight", "Too loose"].map((f) => <button key={f} type="button" aria-pressed={S.fit[k] === f} onClick={() => set((s) => ({ fit: { ...s.fit, [k]: s.fit[k] === f ? "" : f } }))}>{f}</button>)}
          </div>
        </div>
      ))}
    </div>
  </Page>
);

function Audience({ S, set }) {
  const draw = () => {
    const all = AUDIENCE.map((_, i) => i);
    const seen = S.seen.length < all.length ? S.seen : [S.who];
    const left = all.filter((i) => !seen.includes(i));
    const who = left[Math.floor(Math.random() * left.length)];
    set({ who, seen: [...seen, who] });
  };
  const w = AUDIENCE[S.who];
  if (!w) {
    return (
      <Page print="ch" size="big">
        <h2>Who is listening today?</h2>
        <p className="sub">Draw a card. Then change your words to fit that person.</p>
        <div className="row"><button type="button" className="btn on" onClick={draw}>Draw your audience</button></div>
      </Page>
    );
  }
  return (
    <Page print={w[2]} size="big">
      <p className="sub">Your audience today</p>
      <h2>{w[0]}</h2>
      <p className="se lec">{w[1]}</p>
      <button type="button" className="link end" onClick={draw}>Draw again</button>
    </Page>
  );
}

function Runway({ S, mine }) {
  const [asked, setAsked] = useState(0);
  const w = AUDIENCE[S.who];
  const questions = w ? w[3] : ["What does that word mean?", "Could you give me an example?"];
  return (
    <Page print={mine}>
      <h2>{S.topic || "Your lecture"}</h2>
      {w && <p className="sub">For {lower(w[0])}</p>}
      <div className="cue">{PARTS.map(([k, n]) => <div key={k}><small>{n}</small>{S.notes[k] || "..."}</div>)}</div>
      <Timer seconds={120} />
      <button type="button" className="btn" style={{ alignSelf: "flex-start" }} disabled={asked >= questions.length} onClick={() => setAsked(asked + 1)}>{asked ? "Next question" : "Take a question"}</button>
      {asked > 0 && <p className="se lec ans">“{questions[asked - 1]}”</p>}
    </Page>
  );
}

const PAGES = [
  { step: "Cover", time: "", print: "gi", View: ({ go }) => <Cover title="Define it" lesson={1} go={go} /> },
  { step: "Sketch", time: "0 to 3 min", print: "mine", View: Sketch },
  { step: "Pattern", time: "3 to 5 min", print: "st", View: Read },
  { step: "Pattern", time: "5 to 8 min", print: "pi", View: FindParts },
  { step: "Cut", time: "8 to 10 min", print: "bi", View: Definitions },
  { step: "Cut", time: "10 to 13 min", print: "pl", View: Metaphors },
  { step: "Fitting", time: "13 to 17 min", print: "mine", View: Fitting },
  { step: "Runway", time: "17 to 18 min", print: "ch", View: Audience },
  { step: "Runway", time: "18 to 22 min", print: "mine", View: Runway },
  { step: "Mirror", time: "22 to 25 min", print: "gi", View: (p) => <Mirror {...p} next={2} homework="send a one-minute voice message about one object in your studio. Use one metaphor." /> },
];

const SCRIPT = [
  ["Cover", [
    ["Say","“Today you're going to make a lecture the way you make a garment. We start with a rough sketch, and we finish on the runway.”"],
    ["Do","Click Start."],
  ]],
  ["Choose and explain", [
    ["Say","“Choose one technique you know well.”"],
    ["Say","“I'm a first-year student on my first day. What is {t}? You have one minute. Go.”"],
    ["Do","Start the timer. Don't correct him. Write down two phrases you liked and two places where you got lost."],
    ["Say","“I loved it when you said ___. I got lost when you said ___. We'll fix that today.”"],
    ["If","He wants to start again: “No, leave it rough. That's what a sketch is for.”"],
  ]],
  ["Read the model", [
    ["Say","“Now look at a finished piece. Please read it aloud, as if your students are in front of you.”"],
    ["Say","“The lecturer uses the term 'dress form'. What happens right after it?”"],
    ["Answer","The lecturer explains it in the same sentence."],
  ]],
  ["Find the four parts", [
    ["Say","“It has a hook, a definition, a metaphor and a reason why it matters. Where does each one start?”"],
    ["Do","Let him find all four first. Then click the buttons to check."],
    ["Say","“Which sentence would your students still remember tomorrow? Why?”"],
    ["If","He says the metaphor: “Exactly. So your lecture needs one too.”"],
  ]],
  ["Stronger definitions", [
    ["Say","“This sentence is weak. Make it stronger. Start with 'a technique in which'.”"],
    ["Do","Let him try, then show the stronger version. His doesn't have to match it. Click 2 for the next one."],
    ["If","He says “it is when”: “What kind of thing is it? A technique? A material? Start there.”"],
  ]],
  ["Metaphors", [
    ["Say","“Shakespeare compared life to a stage, because everyone in the room knew a theater. Now you. Pleats are...”"],
    ["Do","Let him finish all three. Show the example only after he tries."],
    ["If","He gets stuck: “What does it look like? What do people have at home that is similar?”"],
    ["If","It's pretty but unclear: “That's beautiful. Would a beginner understand it better now?”"],
  ]],
  ["Plan and try it on", [
    ["Say","“Now make your own. Key words only. You have two minutes.”"],
    ["Say","“Good. Try it on me, one part at a time.”"],
    ["Do","Mark each part. Too tight: too much at once, you got lost. Too loose: too general, you couldn't picture it."],
    ["Say","Too tight: “Can you say that in two short sentences?”"],
    ["Say","Too loose: “Give me one detail I can see or touch.”"],
  ]],
  ["Meet the audience", [
    ["Do","Ask him to stand up and draw a card."],
    ["Say","“This is your audience today. What will you change for them?”"],
    ["Say","“Just before your metaphor, stop for one full second.”"],
  ]],
  ["Give the lecture", [
    ["Say","“You have two minutes. The runway is yours.”"],
    ["Do","Start the timer and stay in character. Don't interrupt."],
    ["Do","When he finishes, click Take a question and ask it in character. Do it twice."],
    ["If","He freezes: “Take your time. You can say: That's a good question. Let me put it another way.”"],
  ]],
  ["Look in the mirror", [
    ["Say","“Give your first try a score. Now score your lecture.”"],
    ["Say","“I agree about ___. For me, ___ improved the most, because ___.”"],
    ["Say","“One phrase to fix: you said ___. Try it again with ___.”"],
    ["Say","“What is your one goal for next lesson?”"],
    ["Say","“Before we meet again, send me a one-minute voice message about one object in your studio. Use one metaphor.”"],
  ]],
];

export default function AtelierDefineItLesson() {
  return <AtelierPlayer id="lesson-1" title="The Atelier: Define It" pages={PAGES} script={SCRIPT} />;
}
