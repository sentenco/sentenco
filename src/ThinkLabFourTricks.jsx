import { useState } from "react";
import { ThinkLabPlayer, Logo, TL, At, Pill, Pic, Reveal, OneAnswer, Choice } from "./thinkLabKit.jsx";

// Think Lab for Eitan, Lesson 1: Four Tricks in an Argument (straw man, ad hominem, false dilemma, bandwagon).
// Trimmed 2026-12-17: one short definition and example per trick, two thinking questions each (with model
// answers), Name the Trick x6 (two are fair, so "No fallacy" is a real answer), Fix It x2, Fallacy Hunt.
// Pictures go in public/think-lab/four-tricks/ (labelled slots show until they exist).

const TITLE = "Four Tricks in an Argument";
const IMG = "/think-lab/four-tricks";

const Hl = ({ c = TL.pink, children }) => (
  <span style={{ background: c, borderRadius: 999, padding: "0 9px" }}>{children}</span>
);

const T = [
  {
    key: "straw-man", name: "Straw Man", c: TL.pink,
    gimmick: "Attacking a scarecrow, not the real argument.",
    def: "Twisting someone's argument so it is easier to attack.",
    lines: [
      ["A", <>"Students should have <Hl c={TL.blue}>less homework</Hl> so they have more time to rest."</>],
      ["B", <>"So you think students should <Hl>never study</Hl>?"</>],
    ],
    remember: "Straw Man = changing someone's argument",
    pic: "scarecrow being punched",
    qs: [
      ["Why is it easier to attack an exaggerated argument?", "An extreme idea is easy to prove wrong, so B looks like the winner without answering the real point."],
      ["How can you make sure you are answering someone's real argument?", "Repeat their point in your own words first, and ask: \"Is that what you mean?\""],
    ],
  },
  {
    key: "ad-hominem", name: "Ad Hominem", c: TL.blue,
    gimmick: "Attack the person, not the point.",
    def: "Attacking the person instead of their argument.",
    lines: [
      ["A", "\"We should reduce plastic waste.\""],
      ["B", <>"Why should anyone listen to you? <Hl c={TL.blue}>You're not even an environmental scientist.</Hl>"</>],
    ],
    remember: "Ad Hominem = attacking the person",
    pic: "boxer punching a person, not a sign",
    qs: [
      ["Does insulting someone prove that their argument is wrong?", "No. An argument is right or wrong because of its reasons, not because of who says it."],
      ["Is it ever fair to question who is speaking? When?", "Sometimes: if the person gains money from the claim, or the topic needs real expertise. But that is a reason to check, not proof they are wrong."],
    ],
  },
  {
    key: "false-dilemma", name: "False Dilemma", c: TL.yellow,
    gimmick: "Only two doors, but there are more.",
    def: "Offering only two choices when more exist.",
    lines: [
      ["A", "\"I don't want to join the school competition.\""],
      ["B", <>"<Hl c={TL.yellow}>Either</Hl> you join the competition, <Hl c={TL.yellow}>or</Hl> you don't care about our school."</>],
    ],
    remember: "False Dilemma = limiting the choices",
    pic: "two doors with more hidden",
    qs: [
      ["Does every situation with two choices involve a false dilemma?", <>No. Sometimes there really are only two options, like a light being <b>on or off</b>. It is a trick only when more options exist.</>],
      ["Why might someone give you only two options on purpose?", "To pressure you. If one option sounds terrible, you feel forced to choose the other."],
    ],
  },
  {
    key: "bandwagon", name: "Bandwagon", c: TL.mint,
    gimmick: "Everyone is doing it, so it must be right.",
    def: "Saying something is right just because many people do it.",
    lines: [
      ["A", "\"This phone must be the best phone.\""],
      ["B", "\"Why?\""],
      ["A", <>"Because <Hl c={TL.mint}>millions of people use it</Hl>!"</>],
    ],
    remember: "Bandwagon = following the crowd",
    pic: "crowd jumping on a wagon",
    qs: [
      ["A product is very popular. Does that prove it is good? Why else could it be popular?", "No. It can be popular because of advertising, price, fashion or friends having it."],
      ["When is it reasonable to follow what most people do?", "When those people are experts with evidence, like dentists on brushing, or for simple shared rules, like which side of the road to drive on."],
    ],
  },
];

const NONE = ["No fallacy", TL.mist];
const OPTS = [...T.map((t) => [t.name, t.c]), NONE];
const ix = (k) => (k === "none" ? 4 : T.findIndex((t) => t.key === k));

const CASES = [
  [[["A", "\"We should have longer lunch breaks.\""], ["B", "\"So you want students to spend the entire day eating?\""]], "straw-man", "\"Longer lunch breaks\" became \"eating all day\"."],
  [[["", "\"This restaurant must be excellent because it has thousands of customers.\""]], "bandwagon", "Lots of customers doesn't prove the food is excellent."],
  [[["A", "\"We should hire more employees.\""], ["B", "\"You can't even manage your own schedule!\""]], "ad-hominem", "B attacks A's schedule, not the idea of hiring."],
  [[["", "\"Most dentists recommend brushing twice a day, so I do it too.\""]], "none", "Dentists are experts with evidence. Trusting experts is not following a crowd."],
  [[["", "\"If you don't support this plan, you clearly don't want the company to succeed.\""]], "false-dilemma", "You can doubt this plan and still want the company to succeed."],
  [[["A", "\"We should have longer lunch breaks.\""], ["B", "\"Then school would finish later, and some students have to catch early buses.\""]], "none", "B gives a real reason against the idea. That's a fair counter-argument."],
];

const Head = ({ children, c, y = 40, x = 64 }) => (
  <At x={x} y={y} style={{ display: "flex", alignItems: "center", gap: 10 }}><Logo /><Pill c={c}>{children}</Pill></At>
);

// A / B lines inside a white card.
const Talk = ({ lines, size = 22 }) =>
  lines.map(([who, text], i) => (
    <div key={i} style={{ display: "flex", gap: 14, alignItems: "flex-start", padding: "5px 0", fontSize: size, fontWeight: 500, lineHeight: 1.35 }}>
      {who && <span className="tl-n" style={{ width: 30, height: 30, fontSize: 14, marginTop: 1, "--c": who === "A" ? "#F1EBFF" : "#FFE6F2" }}>{who}</span>}
      <span>{text}</span>
    </div>
  ));

/* ---------- Opening ---------- */

const Cover = (
  <>
    <At x={64} y={70} style={{ display: "flex", alignItems: "center", gap: 10 }}><Logo /><Pill>Think Lab · 01</Pill></At>
    <At x={64} y={132} w={600}>
      <h1 className="tl-h1">Four Tricks in an Argument</h1>
      <div className="tl-sub" style={{ marginTop: 16 }}>How people win arguments without being right.</div>
    </At>
    <At x={64} y={364} w={560} style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
      {T.map((t) => <Pill key={t.key} c={t.c} style={{ fontSize: 18, padding: "11px 20px" }}>{t.name}</Pill>)}
    </At>
    <Pic src={`${IMG}/cover.png`} label="two people arguing" x={636} y={110} size={260} />
  </>
);

function WarmUp() {
  const [pick, setPick] = useState(-1);
  const replies = [
    ["\"So you just want to skip school?\"", false],
    ["\"Then we'd lose maths time. Could we start earlier instead?\"", true],
  ];
  return (
    <>
      <Head>Warm-up · Which reply is fair?</Head>
      <At x={64} y={100} w={832} className="tl-clay" style={{ padding: "18px 26px" }}>
        <Talk lines={[["A", "\"We should have a shorter school day on Fridays.\""]]} size={23} />
      </At>
      <At x={64} y={200} w={832} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {replies.map(([text, fair], i) => {
          const on = pick === i;
          return (
            <button
              key={i}
              type="button"
              className="tl-btn tl-clay"
              onClick={() => setPick(i)}
              style={{
                textAlign: "left", padding: "20px 24px", minHeight: 130, fontSize: 21, fontWeight: 600, lineHeight: 1.35, cursor: "pointer",
                outline: on ? `5px solid ${fair ? TL.mint : TL.pink}` : "none",
              }}
            >
              <span className="tl-n" style={{ width: 30, height: 30, fontSize: 14, marginBottom: 10, "--c": "#FFE6F2" }}>B{i + 1}</span>
              {text}
            </button>
          );
        })}
      </At>
      {pick >= 0 && (
        <At x={64} y={372} w={832} key={pick}>
          <div className="tl-ans">
            {replies[pick][1]
              ? <><b>Fair.</b> B2 answers what A really said and gives a reason. B1 changes A's idea into "skip school".</>
              : <><b>Not fair.</b> A never said "skip school". B1 changes the idea. B2 answers the real point.</>}
          </div>
        </At>
      )}
    </>
  );
}

/* ---------- One trick = learn, then think ---------- */

const learn = (t, n) => (
  <>
    <Head c={t.c}>Trick {n} of 4</Head>
    <At x={64} y={96}><h2 className="tl-h2">{t.name}</h2></At>
    <At x={64} y={168}>
      <span className="tl-pill" style={{ background: "#fff", fontSize: 18, padding: "9px 20px", borderRadius: "999px 999px 999px 8px" }}>{t.gimmick}</span>
    </At>
    <At x={64} y={228} w={540} style={{ fontSize: 24, fontWeight: 600, lineHeight: 1.3 }}>{t.def}</At>
    <At x={64} y={300} w={540} className="tl-clay" style={{ padding: "14px 24px" }}>
      <Talk lines={t.lines} size={t.lines.length > 2 ? 19 : 20} />
    </At>
    <Pic src={`${IMG}/${t.key}.png`} label={t.pic} x={646} y={110} size={250} />
  </>
);

const questions = (t) => (
  <>
    <Head c={t.c}>{t.name} · Think about it</Head>
    <Reveal big y={110} ansY={330} items={t.qs} color={t.c} />
  </>
);

/* ---------- Name the Trick ---------- */

const nameIt = ([lines, key, why], n) => (
  <>
    <Head>Name the trick {n} / {CASES.length}</Head>
    <At x={64} y={100} w={832} className="tl-clay" style={{ padding: "18px 28px", minHeight: 150, display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <Talk lines={lines} size={22} />
    </At>
    <Choice y={290} options={OPTS} correct={ix(key)} why={<><b>{OPTS[ix(key)][0]}.</b> {why}</>} popY={390} gap={12} />
  </>
);

/* ---------- Fix It ---------- */

const fixIt = (n, lines, trick, model) => (
  <>
    <Head>Fix It {n} / 2 · Make B's reply fair</Head>
    <At x={64} y={100} w={832} className="tl-clay" style={{ padding: "18px 28px" }}>
      <Talk lines={lines} size={22} />
      <div style={{ marginTop: 8 }}><Pill c={trick.c} style={{ fontSize: 14, padding: "6px 14px", boxShadow: "none" }}>{trick.name}</Pill></div>
    </At>
    <OneAnswer x={64} y={300}>
      <b>Fair reply:</b> {model}
    </OneAnswer>
  </>
);

/* ---------- Fallacy Hunt ---------- */

const CHAT = [
  ["Noa", "Let's go to the science museum for the trip.", null],
  ["Ido", "So you want the whole trip to be boring lectures?", "straw-man"],
  ["Maya", "Everyone voted for the water park, so it's the best.", "bandwagon"],
  ["Tom", "The museum is closer, so the bus ride is shorter.", null],
  ["Ido", "Either the water park, or this trip is pointless.", "false-dilemma"],
];
const FACE = { Noa: TL.lilac, Ido: TL.pink, Maya: TL.yellow, Tom: TL.mint };

function Hunt() {
  const [flag, setFlag] = useState([]);
  const found = CHAT.filter((m, i) => m[2] && flag.includes(i)).length;
  return (
    <>
      <Head>Fallacy Hunt · Find the 3 tricks</Head>
      <At x={760} y={40}><Pill c={found === 3 ? TL.mint : "#fff"}>Found {found} / 3</Pill></At>
      <At x={64} y={96} w={832}>
        {CHAT.map(([who, text, key], i) => {
          const on = flag.includes(i);
          const t = key && T[ix(key)];
          return (
            <button
              key={i}
              type="button"
              className="tl-btn"
              onClick={() => setFlag((f) => (f.includes(i) ? f : [...f, i]))}
              style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", background: "transparent", padding: "5px 0", cursor: "pointer", textAlign: "left" }}
            >
              <span className="tl-n" style={{ width: 44, height: 44, fontSize: 15, "--c": FACE[who] }}>{who[0]}</span>
              <span style={{ background: "#fff", borderRadius: "22px 22px 22px 6px", padding: "9px 18px", fontSize: 19, fontWeight: 500, boxShadow: "0 6px 14px rgba(140,110,200,.12)" }}>{text}</span>
              <span style={{ marginLeft: "auto", flex: "none" }}>
                {on
                  ? <Pill c={t ? TL.hot : TL.mist} style={{ fontSize: 14, padding: "6px 14px", color: t ? "#fff" : TL.soft }}>{t ? t.name : "Fair point"}</Pill>
                  : <span style={{ display: "inline-block", width: 44, textAlign: "center", fontWeight: 600, fontSize: 14, borderRadius: 999, padding: "6px 0", border: "2px dashed #D6CCEE", color: TL.faint }}>?</span>}
              </span>
            </button>
          );
        })}
      </At>
      {found === 3 && (
        <At x={64} y={412} w={832}>
          <div className="tl-ans"><b>All 3 found.</b> Ido: straw man and false dilemma. Maya: bandwagon. Noa and Tom argue fairly.</div>
        </At>
      )}
    </>
  );
}

/* ---------- Wrap-up ---------- */

const Wrap = (
  <>
    <Head>Wrap-up</Head>
    <At x={64} y={100} w={832}><h2 className="tl-h2" style={{ fontSize: 52 }}>Four tricks, spotted.</h2></At>
    <At x={64} y={182} w={832} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      {T.map((t) => (
        <div key={t.key} className="tl-clay" style={{ padding: "14px 20px", display: "flex", alignItems: "center", gap: 14 }}>
          <Pill c={t.c} style={{ boxShadow: "none", width: 150, justifyContent: "center" }}>{t.name}</Pill>
          <span style={{ fontSize: 17, fontWeight: 500, whiteSpace: "nowrap" }}>{t.remember.split("= ")[1]}</span>
        </div>
      ))}
    </At>
    <At x={64} y={420} style={{ display: "flex", gap: 12, alignItems: "center" }}>
      <span className="tl-pop">Lesson complete</span>
    </At>
  </>
);

const SLIDES = [
  Cover,
  <WarmUp />,
  ...T.flatMap((t, i) => [learn(t, i + 1), questions(t)]),
  ...CASES.map((c, i) => nameIt(c, i + 1)),
  fixIt(1, [["A", "\"Students should be allowed to use technology in class.\""], ["B", "\"You just want students to play games all day.\""]], T[0],
    "\"Technology can help, but how would teachers stop students from playing games?\""),
  fixIt(2, [["A", "\"We should hire more employees.\""], ["B", "\"You can't even manage your own schedule!\""]], T[1],
    "\"More employees cost a lot of money. Can we afford it right now?\""),
  <Hunt />,
  Wrap,
];

export default function ThinkLabFourTricks() {
  return <ThinkLabPlayer title={TITLE} slides={SLIDES} />;
}
