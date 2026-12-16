import { useState } from "react";
import { ThinkLabPlayer, Logo, TL, At, Pill, Pic, Reveal, OneAnswer, Choice } from "./thinkLabKit.jsx";

// Think Lab for Eitan: Psychological Defense Mechanisms (B1-B2, about 25 minutes).
// Trimmed 2026-12-17: one short definition and example per mechanism, then two thinking questions
// (with model answers). Yes/No checks, the recall questions and the gap-fill review were cut.
// Mind Detective became Say vs feel: flip a card from what someone says to what they feel, then name it.
// Pictures go in public/think-lab/defense-mechanisms/ (labelled slots show until they exist).

const TITLE = "Defense Mechanisms";
const IMG = "/think-lab/defense-mechanisms";

const M = [
  {
    key: "denial", name: "Denial", c: TL.pink,
    gimmick: "That isn't happening!",
    def: "Refusing to accept a painful reality.",
    sit: "After several warnings about his work, a man says:",
    quote: "My performance is perfectly fine.",
    says: "There is no problem.",
    pic: "man ignoring warning letters",
    qs: [
      ["If denial protects us from pain, why can it be dangerous?", "The problem doesn't go away. Debts, health warnings or bad grades keep growing, so a small pain now becomes a bigger one later."],
      ["Can a person in denial truly believe there is no problem?", "Yes. Denial is often unconscious, so they really believe it. That's why arguing with them rarely works."],
    ],
  },
  {
    key: "projection", name: "Projection", c: TL.blue,
    gimmick: "It's not me. It's you!",
    def: "Seeing your own unwanted feelings in someone else.",
    sit: "A boy who is secretly jealous tells his classmate:",
    quote: "You're just jealous of me!",
    says: "You're the one who feels that way.",
    pic: "boy pointing at classmate",
    qs: [
      ["Why is it easier to see a fault in someone else than in yourself?", "Admitting it hurts how we see ourselves. Seeing it in others lets us keep a good picture of ourselves."],
      ["If someone keeps accusing others of the same thing, what might that tell you?", "It may be a feeling or habit they have themselves but can't admit."],
    ],
  },
  {
    key: "rationalization", name: "Rationalization", c: TL.yellow,
    gimmick: "I have a good excuse!",
    def: "Using a good-sounding excuse to hide the real reason.",
    sit: "A student who didn't study fails and says:",
    quote: "Exams don't measure intelligence anyway.",
    says: "I had a good reason.",
    pic: "student shrugging at failed test",
    qs: [
      ["How can you tell a real reason from an excuse?", "Ask when the reason appeared. A real reason exists before the result. An excuse appears afterwards to make us feel better."],
      ["How is rationalization different from denial?", <>Denial refuses the fact: <b>"I didn't fail."</b> Rationalization accepts it but excuses it: <b>"I failed, but exams don't matter."</b></>],
    ],
  },
  {
    key: "displacement", name: "Displacement", c: TL.mint,
    gimmick: "Taking it out on the wrong person!",
    def: "Taking your feelings out on a safer target.",
    sit: "His boss criticizes him at work. At home, he shouts at his family.",
    quote: null,
    says: "I take it out on someone safer.",
    pic: "man shouting at home after work",
    qs: [
      ["Why do people often take their anger out on the people closest to them?", "Family feels safe. Shouting at a boss has a cost, but the people who love us are less likely to punish us."],
      ["What could the man do with his anger instead?", "Calm down before going home, talk about what happened, exercise, or speak to his manager later. (Turning it into exercise would be sublimation.)"],
    ],
  },
  {
    key: "repression", name: "Repression", c: TL.lilac,
    gimmick: "The mind locks the memory away.",
    def: "The mind pushes painful memories out of awareness, without you choosing it.",
    sit: "Someone can't recall parts of a frightening childhood event, although they never tried to forget it.",
    quote: null,
    says: "(I don't remember.)",
    pic: "memory locked in a box",
    qs: [
      ["How is repression different from choosing not to think about something?", <>Choosing not to think about it is conscious (that is called <b>suppression</b>). Repression happens without the person deciding.</>],
      ["If a memory is locked away, can it still affect us?", "Yes. People can feel fear or stress in similar situations without knowing why."],
    ],
  },
  {
    key: "sublimation", name: "Sublimation", c: TL.peach,
    gimmick: "Turn negative energy into something positive!",
    def: "Turning difficult feelings into something productive.",
    sit: "Instead of hurting anyone, an angry teen puts all that energy into boxing.",
    quote: null,
    says: "I'll turn this into something good.",
    pic: "angry teen hitting a punching bag",
    qs: [
      ["Why is sublimation seen as the healthiest defense mechanism?", "Nobody gets hurt, and the result is useful: fitness, art, music, skills."],
      ["Is sublimation still a way of avoiding the real feeling?", "Partly. The feeling is redirected, not solved. But it is a safe way to release it."],
    ],
  },
];

const OPTS = M.map((m) => [m.name, m.c]);
const idx = (key) => M.findIndex((m) => m.key === key);

// Say vs feel: what someone says, then (flip) what they really feel, then name the mechanism.
const CASES = [
  ["That test was stupid anyway.", "I'm embarrassed that I failed.", "rationalization", "A nice excuse hides the real reason."],
  ["Why are YOU always in such a bad mood?", "I'm in a terrible mood, and I can't admit it.", "projection", "Her own mood is put onto someone else."],
  ["Get out of my room! You're so annoying!", "I'm furious at my coach for embarrassing me.", "displacement", "The anger lands on a safer target: his little brother."],
  ["My parents fighting? It's fine. Everything's normal.", "I'm scared our family is falling apart.", "denial", "He refuses to accept what is really happening."],
  ["I'm going to write a song about it.", "I'm heartbroken after the breakup.", "sublimation", "The pain becomes something creative."],
  ["What accident? I don't remember anything like that.", "That memory is too frightening to face.", "repression", "The mind keeps the memory away without choosing to."],
];

const Head = ({ children, c, y = 40 }) => (
  <At x={64} y={y} style={{ display: "flex", alignItems: "center", gap: 10 }}><Logo /><Pill c={c}>{children}</Pill></At>
);

/* ---------- Part 1 ---------- */

const Cover = (
  <>
    <At x={64} y={70} style={{ display: "flex", alignItems: "center", gap: 10 }}><Logo /><Pill>Think Lab</Pill></At>
    <At x={64} y={132} w={600}>
      <h1 className="tl-h1">Defense Mechanisms</h1>
      <div className="tl-sub" style={{ marginTop: 16 }}>The mind's invisible shield</div>
    </At>
    <At x={64} y={348} w={560} style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
      {M.map((m) => <Pill key={m.key} c={m.c} style={{ fontSize: 18, padding: "11px 20px" }}>{m.name}</Pill>)}
    </At>
    <Pic src={`${IMG}/cover.jpg`} label="mind with a shield" x={636} y={110} size={260} />
  </>
);

const Hook = (
  <>
    <Head>Warm-up · Why does he say this?</Head>
    <At x={64} y={110} w={540} style={{ fontSize: 22, fontWeight: 500, color: TL.soft }}>A student gets a very low exam score. He says:</At>
    <At x={64} y={160} w={540}>
      <div className="tl-clay" style={{ padding: "22px 28px", borderRadius: "30px 30px 30px 8px", fontSize: 28, fontWeight: 600, lineHeight: 1.3 }}>
        "The teacher made the exam too difficult. It's <span style={{ background: TL.pink, borderRadius: 999, padding: "0 10px" }}>not my fault</span>."
      </div>
    </At>
    <OneAnswer x={64} y={350} w={540}>Admitting the low score feels bad, so he blames the teacher to protect himself.</OneAnswer>
    <Pic src={`${IMG}/hook.jpg`} label="student with a low test score" x={646} y={110} size={250} />
  </>
);

const Define = (
  <>
    <Head>What are defense mechanisms?</Head>
    <At x={64} y={120} w={832} className="tl-clay" style={{ padding: "30px 36px", fontSize: 30, fontWeight: 600, lineHeight: 1.35 }}>
      Mental strategies we use, <span style={{ background: TL.yellow, borderRadius: 999, padding: "0 10px" }}>often without noticing</span>, to protect ourselves from painful feelings.
    </At>
    <At x={64} y={330} w={832} style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
      {[["Often unconscious", TL.pink], ["Everyone uses them", TL.mint], ["Can hide reality", TL.blue]].map(([t, c]) => (
        <Pill key={t} c={c} style={{ fontSize: 19, padding: "12px 22px" }}>{t}</Pill>
      ))}
    </At>
  </>
);

const Part1Qs = (
  <>
    <Head>Think about it</Head>
    <Reveal
      big
      y={110}
      ansY={330}
      items={[
        ["Why might someone avoid accepting an uncomfortable truth?", "Accepting it brings painful feelings like guilt, shame or fear. Avoiding it feels better, at least for now."],
        ["If defense mechanisms happen without noticing, how could we ever catch ourselves using one?", "Often other people notice first. Or we see a pattern later: the same excuse, the same anger. Thinking back after the moment helps."],
      ]}
    />
  </>
);

/* ---------- Part 2: one mechanism = learn, then think ---------- */

const learn = (m, n) => (
  <>
    <Head c={m.c}>Mechanism {n} of 6</Head>
    <At x={64} y={96}><h2 className="tl-h2">{m.name}</h2></At>
    <At x={64} y={168}>
      <span className="tl-pill" style={{ background: "#fff", fontSize: 19, padding: "9px 20px", borderRadius: "999px 999px 999px 8px" }}>"{m.gimmick}"</span>
    </At>
    <At x={64} y={228} w={540} style={{ fontSize: 24, fontWeight: 600, lineHeight: 1.3 }}>{m.def}</At>
    <At x={64} y={322} w={540} className="tl-clay" style={{ padding: "18px 26px" }}>
      {m.quote ? (
        <>
          <div style={{ fontSize: 17, fontWeight: 500, color: TL.soft, lineHeight: 1.35 }}>{m.sit}</div>
          <div style={{ fontSize: 22, fontWeight: 600, lineHeight: 1.3, marginTop: 6 }}>"{m.quote}"</div>
        </>
      ) : (
        <div style={{ fontSize: 20, fontWeight: 500, lineHeight: 1.4 }}>{m.sit}</div>
      )}
    </At>
    <Pic src={`${IMG}/${m.key}.jpg`} label={m.pic} x={646} y={110} size={250} />
  </>
);

const questions = (m) => (
  <>
    <Head c={m.c}>{m.name} · Think about it</Head>
    <Reveal big y={110} ansY={330} items={m.qs} color={m.c} />
  </>
);

/* ---------- Part 3: compare ---------- */

const Compare = (
  <>
    <Head>The six, side by side</Head>
    <At x={64} y={100} w={832} className="tl-clay" style={{ padding: "14px 24px" }}>
      {M.map((m, i) => (
        <div key={m.key} style={{ display: "flex", alignItems: "center", gap: 22, padding: "8px 0", borderTop: i ? "2px dashed #F0EAFB" : "none" }}>
          <Pill c={m.c} style={{ width: 190, justifyContent: "center", fontSize: 17, padding: "8px 0", boxShadow: "none" }}>{m.name}</Pill>
          <span style={{ fontSize: 22, fontWeight: 600 }}>"{m.says}"</span>
        </div>
      ))}
    </At>
  </>
);

/* ---------- Part 4: Say vs feel ---------- */

function SayFeel({ c: [say, feel, key, why], n }) {
  const [open, setOpen] = useState(false);
  const m = M[idx(key)];
  return (
    <>
      <Head>Say vs feel {n} / {CASES.length}</Head>
      <div className={`tl-flip ${open ? "open" : ""}`} style={{ left: 180, top: 92, width: 600, height: 150 }}>
        <div className="in">
          <div className="tl-face tl-clay"><small>What they say</small><div>"{say}"</div></div>
          <div className="tl-face back"><small>What they really feel</small><div>{feel}</div></div>
        </div>
      </div>
      {!open ? (
        <At x={0} y={286} w={960} style={{ textAlign: "center" }}>
          <button type="button" className="tl-btn tl-pop" style={{ cursor: "pointer", border: 0, color: "#fff" }} onClick={() => setOpen(true)}>What do they really feel?</button>
        </At>
      ) : (
        <>
          <At x={64} y={256} w={832} style={{ textAlign: "center", fontWeight: 600, fontSize: 18, color: TL.soft }}>Which mechanism is it?</At>
          <Choice y={286} cols={3} options={OPTS} correct={idx(key)} why={<><b>{m.name}.</b> {why}</>} popY={428} />
        </>
      )}
    </>
  );
}

const FollowUp = (
  <>
    <Head>Think about it</Head>
    <Reveal
      big
      y={110}
      ansY={330}
      items={[
        ["Displacement and sublimation both redirect feelings. What is the key difference?", <>Where the energy goes. <b>Displacement</b> hits a safer target. <b>Sublimation</b> turns it into something useful.</>],
        ["Which mechanism do you think is the most harmful in the long run? Why?", "Many would say denial: if you never accept a problem, you can never fix it, so it keeps growing."],
      ]}
    />
  </>
);

const Final = (
  <>
    <Head>Final question</Head>
    <At x={64} y={116} w={832}>
      <h2 className="tl-h2" style={{ fontSize: 50, lineHeight: 1.1 }}>Why does the human mind need defense mechanisms?</h2>
    </At>
    <OneAnswer x={64} y={270}>
      They protect us from feelings too painful to face all at once. They help in the short term, but used too much, they stop us from facing reality.
    </OneAnswer>
    <At x={64} y={430}><span className="tl-pop">Lesson complete</span></At>
  </>
);

const SLIDES = [
  Cover,
  Hook,
  Define,
  Part1Qs,
  ...M.flatMap((m, i) => [learn(m, i + 1), questions(m)]),
  Compare,
  ...CASES.map((c, i) => <SayFeel key={i} c={c} n={i + 1} />),
  FollowUp,
  Final,
];
export default function ThinkLabDefenseMechanisms() {
  return <ThinkLabPlayer title={TITLE} slides={SLIDES} />;
}
