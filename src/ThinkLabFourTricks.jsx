import { useState } from "react";
import { ThinkLabPlayer, TL, At, Pill, Pic, Reveal, OneAnswer, Choice, GapLines } from "./thinkLabKit.jsx";

// Think Lab for Eitan, Lesson 1: Four Tricks in an Argument (straw man, ad hominem, false dilemma, bandwagon).
// From the teacher's ChatGPT draft, with the fixes agreed on 2026-12-17: model answers for every question,
// a warm-up, a shuffled Name the Trick round of 10 (the old #7 repeated the false dilemma check, so it is
// replaced, and two "No fallacy" items are added so the answer is never automatic), Fix It, and a
// Fallacy Hunt group chat with 3 hidden tricks.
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
    def: "Changing, exaggerating or misrepresenting someone's argument to make it easier to attack.",
    lines: [
      ["A", <>"Students should have <Hl c={TL.blue}>less homework</Hl> so they have more time to rest."</>],
      ["B", <>"So you think students should <Hl>never study</Hl>?"</>],
    ],
    why: "A never said students should stop studying completely.",
    remember: "Straw Man = changing someone's argument",
    pic: "scarecrow being punched",
    qs: [
      ["What does a person do when using a straw man fallacy?", "They change or exaggerate the other person's argument, then attack that weaker version."],
      ["Does Person B respond to the actual argument?", <>No. B answers <b>"never study"</b>, which A never said.</>],
      ["What part of Person A's statement did Person B exaggerate?", <><b>"Less homework"</b> became <b>"never study"</b>.</>],
      ["Why is it easier to attack an exaggerated argument?", "An extreme idea is easy to prove wrong, so B looks like the winner without answering the real point."],
    ],
    check: [
      ["A", "\"We should spend less money on decorations.\""],
      ["B", "\"You want our school to look ugly and unattractive.\""],
    ],
    checkWhy: <><b>Yes, straw man.</b> "Spend less" became "make the school ugly".</>,
  },
  {
    key: "ad-hominem", name: "Ad Hominem", c: TL.blue,
    gimmick: "Attack the person, not the point.",
    def: "Attacking a person's character, appearance or personal qualities instead of their argument.",
    lines: [
      ["A", "\"We should reduce plastic waste.\""],
      ["B", <>"Why should anyone listen to you? <Hl c={TL.blue}>You're not even an environmental scientist.</Hl>"</>],
    ],
    why: "B attacks A instead of explaining why the idea is wrong.",
    remember: "Ad Hominem = attacking the person",
    pic: "boxer punching a person, not a sign",
    qs: [
      ["What does ad hominem mean?", <>Attacking the person instead of their argument. It is Latin for <b>"to the person"</b>.</>],
      ["What does Person B attack: the argument or the speaker?", "The speaker."],
      ["Does insulting someone prove that their argument is wrong?", "No. An argument is right or wrong because of its reasons, not because of who says it."],
      ["Can a person make a good argument without being an expert?", "Yes. Anyone can give good reasons, and the reasons are what count."],
    ],
    check: [
      ["A", "\"Our company should improve its customer service.\""],
      ["B", "\"You are too young to understand how businesses work.\""],
    ],
    checkWhy: <><b>Yes, ad hominem.</b> A's age says nothing about whether better service is a good idea.</>,
  },
  {
    key: "false-dilemma", name: "False Dilemma", c: TL.yellow,
    gimmick: "Only two doors, but there are more.",
    def: "Presenting two options as the only possible choices and ignoring other reasonable ones.",
    lines: [
      ["A", "\"I don't want to join the school competition.\""],
      ["B", <>"<Hl c={TL.yellow}>Either</Hl> you join the competition, <Hl c={TL.yellow}>or</Hl> you don't care about our school."</>],
    ],
    why: "A might care about the school but have other plans.",
    remember: "False Dilemma = limiting the choices",
    pic: "two doors with more hidden",
    qs: [
      ["How many choices are usually presented in a false dilemma?", <><b>Two.</b></>],
      ["Why can presenting only two options be misleading?", "It hides other reasonable options, so people feel forced to pick one of the two."],
      ["What other reasons might someone have for not joining a competition?", "No time, exams, other activities, feeling nervous, or no interest in that competition."],
      ["Does every situation with two choices involve a false dilemma?", <>No. Sometimes there really are only two options, like a light being <b>on or off</b>. It is a fallacy only when more options exist.</>],
    ],
    check: [["", "\"You either agree with my decision, or you are against the entire team.\""]],
    checkWhy: <><b>Yes, false dilemma.</b> You can disagree and still support the team.</>,
  },
  {
    key: "bandwagon", name: "Bandwagon", c: TL.mint,
    gimmick: "Everyone is doing it, so it must be right.",
    def: "Arguing that something is true or good just because many people believe it, use it or do it.",
    lines: [
      ["A", "\"This phone must be the best phone.\""],
      ["B", "\"Why?\""],
      ["A", <>"Because <Hl c={TL.mint}>millions of people use it</Hl>!"</>],
    ],
    why: "Popularity alone does not prove that a product is the best.",
    remember: "Bandwagon = following the crowd",
    pic: "crowd jumping on a wagon",
    qs: [
      ["What does a person use as evidence in a bandwagon fallacy?", "Popularity: how many people believe, use or do something."],
      ["Does popularity always mean something is good?", <><b>No.</b></>],
      ["Can a popular product still have poor quality?", "Yes. It can be popular because of advertising, price or fashion."],
      ["What other evidence could help determine whether a phone is good?", "Battery life, camera and speed tests, expert reviews, price, and how long it lasts."],
    ],
    check: [["", "\"Everyone in my class cheats on homework, so it must be acceptable.\""]],
    checkWhy: <><b>Yes, bandwagon.</b> Many people doing something wrong doesn't make it right.</>,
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
  [[["A", "\"Students should be allowed to use technology in class.\""], ["B", "\"You just want students to play games all day.\""]], "straw-man", "\"Use technology\" became \"play games all day\"."],
  [[["", "\"If you don't support this plan, you clearly don't want the company to succeed.\""]], "false-dilemma", "You can doubt this plan and still want the company to succeed."],
  [[["", "\"Everyone is buying this product, so it must be worth the money.\""]], "bandwagon", "Buying in large numbers doesn't prove something is worth the money."],
  [[["", "\"You cannot trust his opinion about business. He doesn't even wear formal clothes.\""]], "ad-hominem", "His clothes say nothing about his business ideas."],
  [[["A", "\"We should have longer lunch breaks.\""], ["B", "\"Then school would finish later, and some students have to catch early buses.\""]], "none", "B gives a real reason against the idea. That's a fair counter-argument."],
  [[["", "\"We either ban phones in school completely, or students will never learn anything.\""]], "false-dilemma", "There are options in between, like phones off during lessons."],
];

const Head = ({ children, c, y = 40, x = 64 }) => (
  <At x={x} y={y}><Pill c={c}>{children}</Pill></At>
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
    <At x={64} y={70}><Pill>Think Lab · 01</Pill></At>
    <At x={64} y={132} w={600}>
      <h1 className="tl-h1">Four Tricks in an Argument</h1>
      <div className="tl-sub" style={{ marginTop: 16 }}>How people win arguments without being right.</div>
    </At>
    <At x={64} y={364} w={560} style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
      {T.map((t) => <Pill key={t.key} c={t.c} style={{ fontSize: 18, padding: "11px 20px" }}>{t.name}</Pill>)}
    </At>
    <Pic src={`${IMG}/cover.png`} label="two people arguing" x={650} y={110} size={260} />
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

/* ---------- One trick = learn, questions, check ---------- */

const learn = (t, n) => (
  <>
    <Head c={t.c}>Trick {n} of 4</Head>
    <At x={64} y={88}><h2 className="tl-h2">{t.name}</h2></At>
    <At x={64} y={156}>
      <span className="tl-pill" style={{ background: "#fff", fontSize: 18, padding: "9px 20px", borderRadius: "999px 999px 999px 8px" }}>{t.gimmick}</span>
    </At>
    <At x={64} y={210} w={560} style={{ fontSize: 20, fontWeight: 500, lineHeight: 1.35 }}>{t.def}</At>
    <At x={64} y={278} w={560} className="tl-clay" style={{ padding: "14px 22px" }}>
      <Talk lines={t.lines} size={t.lines.length > 2 ? 18 : 19} />
      <div style={{ fontSize: 15, fontWeight: 500, color: TL.soft, marginTop: 6 }}>→ {t.why}</div>
    </At>
    <Pic src={`${IMG}/${t.key}.png`} label={t.pic} x={672} y={64} size={224} />
    <At x={660} y={314} w={236} style={{ background: TL.plum, color: "#fff", borderRadius: 26, padding: "14px 20px", boxShadow: "0 10px 22px rgba(59,42,90,.22)" }}>
      <div style={{ fontSize: 13, fontWeight: 600, letterSpacing: ".06em", textTransform: "uppercase", color: t.c }}>Remember</div>
      <div style={{ fontSize: 19, fontWeight: 600, lineHeight: 1.3, marginTop: 4 }}>{t.remember}</div>
    </At>
  </>
);

const questions = (t) => (
  <>
    <Head c={t.c}>{t.name} · Answer the questions</Head>
    <Reveal y={96} ansY={352} items={t.qs} color={t.c} />
  </>
);

const check = (t) => (
  <>
    <Head c={t.c}>Is this a {t.name.toLowerCase()} fallacy?</Head>
    <At x={110} y={104} w={740} className="tl-clay" style={{ padding: "22px 30px", minHeight: 150, display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <Talk lines={t.check} size={23} />
    </At>
    <Choice x={290} y={290} w={380} options={[["Yes", "#fff"], ["No", "#fff"]]} correct={0} why={t.checkWhy} popY={384} popX={110} popW={740} />
  </>
);

/* ---------- Review, Name the Trick ---------- */

const Review = (
  <>
    <Head>Quick review · What does each trick do?</Head>
    <GapLines
      y={100}
      rows={[
        ["Straw Man:", "changing or exaggerating someone's argument.", T[0].c],
        ["Ad Hominem:", "attacking the person instead of the argument.", T[1].c],
        ["False Dilemma:", "giving only two choices when more exist.", T[2].c],
        ["Bandwagon:", "using popularity as proof that something is right.", T[3].c],
      ]}
    />
  </>
);

const nameIt = ([lines, key, why], n) => (
  <>
    <Head>Name the trick {n} / 10</Head>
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
      <button type="button" className="tl-btn tl-pill" style={{ background: "#fff", cursor: "pointer" }} onClick={() => window.close()}>Close</button>
    </At>
  </>
);

const SLIDES = [
  Cover,
  <WarmUp />,
  ...T.flatMap((t, i) => [learn(t, i + 1), questions(t), check(t)]),
  Review,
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
