import { ThinkLabPlayer, TL, At, Pill, Pic, Reveal, OneAnswer, Choice, GapLines } from "./thinkLabKit.jsx";

// Think Lab for Eitan: Psychological Defense Mechanisms (B1-B2, about 25 minutes).
// From the teacher's draft, with model answers for every question and two clearer Mind Detective cases
// (Mark's excuse, Anna's projection) so each case has one right answer. Repression case 6 is new so it
// doesn't repeat the teaching example.
// Pictures go in public/think-lab/defense-mechanisms/ (labelled slots show until they exist).

const TITLE = "Defense Mechanisms";
const IMG = "/think-lab/defense-mechanisms";

const M = [
  {
    key: "denial", name: "Denial", c: TL.pink,
    gimmick: "That isn't happening!",
    def: "Refusing to accept or recognize an uncomfortable reality.",
    sit: "A man gets several warnings about poor performance at work. He says:",
    quote: "My performance is perfectly fine. There's no problem.",
    why: "Accepting the problem would feel too uncomfortable.",
    remember: "Denial = refusing to accept reality",
    pic: "man ignoring warning letters",
    qs: [
      ["What does denial mean?", "Refusing to accept or recognize an uncomfortable reality."],
      ["Why might someone refuse to accept a difficult reality?", "Because accepting it would bring painful feelings like fear, shame or worry."],
      ["Is denial always intentional?", "No. It often happens unconsciously. The person may truly believe there is no problem."],
      ["What problems might happen if someone keeps denying their mistakes?", "The problem never gets fixed, it can grow bigger, and they cannot learn from it."],
    ],
    check: "A person has a serious spending problem, but insists that their money situation is completely under control.",
    checkWhy: <><b>Yes, denial.</b> They refuse to accept a real problem.</>,
  },
  {
    key: "projection", name: "Projection", c: TL.blue,
    gimmick: "It's not me. It's you!",
    def: "Putting your own unwanted feelings, thoughts or behavior onto another person.",
    sit: "A student secretly feels jealous of his classmate. But he keeps telling him:",
    quote: "You're just jealous of me!",
    why: "He can't admit his own jealousy, so he sees it in someone else.",
    remember: "Projection = putting your feelings onto someone else",
    pic: "boy pointing at classmate",
    qs: [
      ["What does projection mean?", "Seeing your own unwanted feelings or behavior in another person instead of in yourself."],
      ["Whose feelings does the person put onto someone else?", "Their own. In the example, it is the student's own jealousy."],
      ["Why might someone blame another person for their own feelings?", "Admitting the feeling is uncomfortable, so it feels safer to see it in someone else."],
      ["How is projection different from denial?", <>Denial says <b>"There is no problem."</b> Projection says <b>"The problem is yours, not mine."</b></>],
    ],
    check: "A person who often lies accuses everyone around them of being dishonest.",
    checkWhy: <><b>Yes, projection.</b> Their own dishonesty is placed onto other people.</>,
  },
  {
    key: "rationalization", name: "Rationalization", c: TL.yellow,
    gimmick: "I have a good excuse!",
    def: "Creating a reasonable-sounding explanation to hide the real reason for your behavior.",
    sit: "A student fails an exam because he did not study. He says:",
    quote: "Exams don't measure intelligence anyway.",
    why: "The excuse makes the failure easier to accept.",
    remember: "Rationalization = making excuses to justify something",
    pic: "student shrugging at failed test",
    qs: [
      ["What does rationalization mean?", "Making a reasonable-sounding excuse to justify your behavior and hide the real reason."],
      ["Why do people create excuses for their actions?", "To protect how they see themselves and avoid guilt or embarrassment."],
      ["Does a reasonable-sounding excuse always explain the real reason?", "No. It can sound logical and still hide the real cause."],
      ["How is rationalization different from denial?", <>Denial refuses the fact: <b>"I didn't fail."</b> Rationalization accepts the fact but excuses it: <b>"I failed, but exams don't matter."</b></>],
    ],
    check: "Someone is not promoted because they always arrive late. They say: \"I didn't want that job anyway. Too much responsibility.\"",
    checkWhy: <><b>Yes, rationalization.</b> The excuse hides the real reason: arriving late.</>,
  },
  {
    key: "displacement", name: "Displacement", c: TL.mint,
    gimmick: "Taking it out on the wrong person!",
    def: "Moving your emotions from the real source to a safer person or object.",
    sit: "A man's manager criticizes him at work. When he gets home, he shouts at his family.",
    quote: null,
    why: "The anger came from work, but his family received it.",
    remember: "Displacement = redirecting your emotions",
    pic: "man shouting at home after work",
    qs: [
      ["What does displacement mean?", "Redirecting your emotions from the real source to a safer target."],
      ["Where did the man's frustration originally come from?", "From work: his manager's criticism."],
      ["Who received his anger instead?", "His family."],
      ["Why might someone express anger toward a different person?", "Showing anger to the real source, like a boss, feels risky, so they choose a safer target."],
    ],
    check: "A student is embarrassed by a teacher in class. Later, at home, he angrily throws his school bag across the room.",
    checkWhy: <><b>Yes, displacement.</b> The anger moves from the teacher to the bag, a safer target.</>,
  },
  {
    key: "repression", name: "Repression", c: TL.lilac,
    gimmick: "The mind locks the memory away.",
    def: "The mind unconsciously keeps painful thoughts and memories out of awareness.",
    sit: "A person had a very upsetting experience as a child, but cannot consciously recall some details of it.",
    quote: null,
    why: "The mind keeps the painful details away. It is not a choice.",
    remember: "Repression = unconsciously keeping painful thoughts out of awareness",
    pic: "memory locked in a box",
    qs: [
      ["What does repression mean?", "The mind unconsciously keeps painful thoughts or memories out of awareness."],
      ["Is repression a conscious or unconscious process?", "Unconscious. The person does not decide it."],
      ["How is repression different from simply choosing to forget something?", <>Choosing not to think about something is conscious (that is called <b>suppression</b>). Repression happens without the person deciding.</>],
      ["Why might the mind keep painful thoughts outside conscious awareness?", "To protect the person from feelings that are too painful to handle."],
    ],
    check: "A person cannot consciously recall certain details of a painful experience, even though they are not deliberately trying to forget it.",
    checkWhy: <><b>Yes, repression.</b> The memory is kept away without the person choosing it.</>,
  },
  {
    key: "sublimation", name: "Sublimation", c: TL.peach,
    gimmick: "Turn negative energy into something positive!",
    def: "Redirecting a difficult impulse into a productive, socially acceptable activity.",
    sit: "A person often feels intense anger. Instead of hurting anyone, they put that energy into boxing and running.",
    quote: null,
    why: "The emotional energy goes into something constructive.",
    remember: "Sublimation = turning difficult impulses into productive activities",
    pic: "angry teen hitting a punching bag",
    qs: [
      ["What does sublimation mean?", "Turning difficult impulses into productive, acceptable activities."],
      ["How can someone redirect negative emotions?", "Through activities like sports, art, music or writing."],
      ["Why is sublimation considered a more constructive defense mechanism?", "Nobody gets hurt, and the result is something useful or healthy."],
      ["What activities can help someone redirect their emotions?", "Exercise, sports, painting, music, writing, building things."],
    ],
    check: "A person feels extremely frustrated and uses painting and music to express those emotions.",
    checkWhy: <><b>Yes, sublimation.</b> Frustration becomes art, a productive outlet.</>,
  },
];

const OPTS = M.map((m) => [m.name, m.c]);
const idx = (key) => M.findIndex((m) => m.key === key);

const CASES = [
  ["Mark fails his exam because he did not study. He says: \"I didn't study on purpose. Studying too much only makes you nervous.\"", "rationalization", "A reasonable-sounding excuse hides the real reason: he didn't study."],
  ["Anna feels insecure about her looks, but she keeps telling her friend: \"You're so insecure about how you look.\"", "projection", "Anna's own insecurity is put onto her friend."],
  ["Peter's manager criticizes him. Later, at home, he shouts at his younger brother.", "displacement", "The anger moves from the manager to a safer target: his brother."],
  ["Lisa refuses to believe that her relationship is ending, even after her partner tells her several times.", "denial", "She refuses to accept the reality in front of her."],
  ["John feels strong anger, but he uses boxing and exercise to manage it.", "sublimation", "The anger goes into a productive activity."],
  ["Maya was badly frightened by a dog as a child. Today she cannot remember the attack at all, although she has never tried to forget it.", "repression", "The painful memory is kept out of awareness without her choosing it."],
];

const Head = ({ children, c, y = 40 }) => (
  <At x={64} y={y}><Pill c={c}>{children}</Pill></At>
);

/* ---------- Part 1 ---------- */

const Cover = (
  <>
    <At x={64} y={70}><Pill>Think Lab</Pill></At>
    <At x={64} y={132} w={600}>
      <h1 className="tl-h1">Defense Mechanisms</h1>
      <div className="tl-sub" style={{ marginTop: 16 }}>The mind's invisible shield</div>
    </At>
    <At x={64} y={348} w={560} style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
      {M.map((m) => <Pill key={m.key} c={m.c} style={{ fontSize: 18, padding: "11px 20px" }}>{m.name}</Pill>)}
    </At>
    <Pic src={`${IMG}/cover.jpg`} label="mind with a shield" x={650} y={110} size={260} />
  </>
);

const Hook = (
  <>
    <Head>Part 1 · Why does he react this way?</Head>
    <At x={64} y={100} w={560} className="tl-clay" style={{ padding: "22px 26px", fontSize: 21, fontWeight: 500, lineHeight: 1.4 }}>
      A student gets a very low exam score. He feels embarrassed and disappointed. Instead of accepting the result, he says:
    </At>
    <At x={64} y={262} w={560}>
      <div className="tl-clay" style={{ padding: "18px 26px", borderRadius: "30px 30px 30px 8px", fontSize: 25, fontWeight: 600, lineHeight: 1.3 }}>
        "The teacher made the exam too difficult. It's <span style={{ background: TL.pink, borderRadius: 999, padding: "0 10px" }}>not my fault</span>."
      </div>
    </At>
    <OneAnswer x={64} y={398} w={560}>Accepting the low score feels bad, so he blames the teacher to protect himself from embarrassment.</OneAnswer>
    <Pic src={`${IMG}/hook.jpg`} label="student with a low test score" x={660} y={100} size={250} />
  </>
);

const Define = (
  <>
    <Head>Part 1 · What are defense mechanisms?</Head>
    <At x={64} y={96} w={832}><h2 className="tl-h2" style={{ fontSize: 52 }}>Defense mechanisms</h2></At>
    <At x={64} y={168} w={832} className="tl-clay" style={{ padding: "22px 28px", fontSize: 24, fontWeight: 500, lineHeight: 1.4 }}>
      Mental strategies that people use, <b style={{ background: TL.yellow, borderRadius: 999, padding: "0 10px", fontWeight: 600 }}>often unconsciously</b>, to protect themselves from uncomfortable emotions, thoughts or situations.
    </At>
    <At x={64} y={300} w={832} className="tl-sub" style={{ fontSize: 18 }}>
      The idea comes from psychoanalytic theory, developed by Sigmund Freud and later expanded by other psychologists.
    </At>
    <At x={64} y={368} w={832} style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
      {[["Often unconscious", TL.pink], ["Help manage stress", TL.mint], ["Can hide reality", TL.blue], ["Everyone uses them", TL.yellow]].map(([t, c]) => (
        <Pill key={t} c={c} style={{ fontSize: 18, padding: "12px 20px" }}>{t}</Pill>
      ))}
    </At>
  </>
);

const Part1Qs = (
  <>
    <Head>Part 1 · Answer the questions</Head>
    <Reveal
      y={96}
      ansY={352}
      items={[
        ["What are defense mechanisms?", "Mental strategies that protect us from uncomfortable feelings, often without us noticing."],
        ["What does unconscious mean?", "Happening without you being aware of it. You don't choose it."],
        ["Why might someone avoid accepting an uncomfortable situation?", "Because accepting it brings painful feelings like guilt, embarrassment, fear or disappointment."],
        ["Can you think of a situation in which someone refuses to accept a mistake?", "For example: a driver hits a parked car and insists the other car was parked badly."],
      ]}
    />
  </>
);

/* ---------- Part 2: one mechanism = learn, questions, check ---------- */

const learn = (m, n) => (
  <>
    <Head c={m.c}>Mechanism {n} of 6</Head>
    <At x={64} y={88}><h2 className="tl-h2">{m.name}</h2></At>
    <At x={64} y={156}>
      <span className="tl-pill" style={{ background: "#fff", fontSize: 19, padding: "9px 20px", borderRadius: "999px 999px 999px 8px" }}>"{m.gimmick}"</span>
    </At>
    <At x={64} y={212} w={560} style={{ fontSize: 21, fontWeight: 500, lineHeight: 1.35 }}>{m.def}</At>
    <At x={64} y={282} w={560} className="tl-clay" style={{ padding: "16px 24px" }}>
      <div style={{ fontSize: 17, fontWeight: 500, color: TL.soft, lineHeight: 1.35 }}>{m.sit}</div>
      {m.quote && <div style={{ fontSize: 21, fontWeight: 600, lineHeight: 1.3, marginTop: 6 }}>"{m.quote}"</div>}
      <div style={{ fontSize: 15, fontWeight: 500, color: TL.soft, marginTop: 8 }}>→ {m.why}</div>
    </At>
    <Pic src={`${IMG}/${m.key}.jpg`} label={m.pic} x={672} y={64} size={224} />
    <At x={660} y={314} w={236} style={{ background: TL.plum, color: "#fff", borderRadius: 26, padding: "14px 20px", boxShadow: "0 10px 22px rgba(59,42,90,.22)" }}>
      <div style={{ fontSize: 13, fontWeight: 600, letterSpacing: ".06em", textTransform: "uppercase", color: m.c }}>Remember</div>
      <div style={{ fontSize: 19, fontWeight: 600, lineHeight: 1.3, marginTop: 4 }}>{m.remember}</div>
    </At>
  </>
);

const questions = (m) => (
  <>
    <Head c={m.c}>{m.name} · Answer the questions</Head>
    <Reveal y={96} ansY={352} items={m.qs} color={m.c} />
  </>
);

const check = (m) => (
  <>
    <Head c={m.c}>Is this an example of {m.name.toLowerCase()}?</Head>
    <At x={110} y={104} w={740} className="tl-clay" style={{ padding: "26px 32px", fontSize: 25, fontWeight: 500, lineHeight: 1.4, textAlign: "center" }}>
      {m.check}
    </At>
    <Choice x={290} y={290} w={380} options={[["Yes", "#fff"], ["No", "#fff"]]} correct={0} why={m.checkWhy} popY={384} popX={110} popW={740} />
  </>
);

/* ---------- Part 3: compare ---------- */

const MAIN = ["Refusing to accept reality", "Putting your feelings onto someone else", "Creating excuses to justify behavior", "Redirecting emotions toward another target", "Unconsciously keeping painful thoughts out of awareness", "Turning difficult impulses into productive activities"];

const Compare = (
  <>
    <Head>Part 3 · Compare the six</Head>
    <At x={64} y={96} w={832} className="tl-clay" style={{ padding: "12px 20px" }}>
      {M.map((m, i) => (
        <div key={m.key} style={{ display: "flex", alignItems: "center", gap: 18, padding: "6px 0", borderTop: i ? "2px dashed #F0EAFB" : "none" }}>
          <Pill c={m.c} style={{ width: 190, justifyContent: "center", fontSize: 17, padding: "8px 0", boxShadow: "none" }}>{m.name}</Pill>
          <span style={{ fontSize: 20, fontWeight: 500 }}>{MAIN[i]}</span>
        </div>
      ))}
    </At>
  </>
);

const SAYS = [
  ["denial", "There is no problem."],
  ["rationalization", "There is a reason why I did that."],
  ["projection", "You are the one who feels that way."],
  ["displacement", "I'm angry at someone, but I take it out on someone else."],
];

const Distinctions = (
  <>
    <Head>Part 3 · What does each one say?</Head>
    <At x={64} y={100} w={832} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
      {SAYS.map(([k, q]) => {
        const m = M[idx(k)];
        return (
          <div key={k} className="tl-clay" style={{ padding: "18px 24px", height: 152, display: "flex", flexDirection: "column", gap: 12 }}>
            <Pill c={m.c} style={{ alignSelf: "flex-start", boxShadow: "none" }}>{m.name}</Pill>
            <div style={{ fontSize: 23, fontWeight: 600, lineHeight: 1.3 }}>"{q}"</div>
          </div>
        );
      })}
    </At>
  </>
);

/* ---------- Part 4: Mind Detective ---------- */

const detective = ([text, key, why], n) => {
  const m = M[idx(key)];
  return (
    <>
      <Head>Mind Detective {n} / 6 · Which mechanism is it?</Head>
      <At x={64} y={100} w={832} className="tl-clay" style={{ padding: "24px 30px", fontSize: 23, fontWeight: 500, lineHeight: 1.4, minHeight: 140, display: "flex", alignItems: "center" }}>
        {text}
      </At>
      <Choice y={272} cols={3} options={OPTS} correct={idx(key)} why={<><b>{m.name}.</b> {why}</>} popY={418} />
    </>
  );
};

const FollowUp = (
  <>
    <Head>Mind Detective · Think about it</Head>
    <Reveal
      y={96}
      ansY={352}
      items={[
        ["Which situation was easiest to identify? Why?", "Most people find Peter easiest: the anger clearly moves from his manager to his brother."],
        ["Which two defense mechanisms are most similar?", <><b>Displacement and sublimation.</b> Both redirect emotions: displacement to a safer target, sublimation into something productive.</>],
        ["Which defense mechanism redirects emotions?", <><b>Displacement.</b> It moves emotions from the real source to a safer person or object.</>],
        ["Which defense mechanism can help someone channel difficult impulses productively?", <><b>Sublimation.</b></>],
      ]}
    />
  </>
);

/* ---------- Part 5: review ---------- */

const Review = (
  <>
    <Head>Part 5 · Complete the sentences</Head>
    <GapLines
      y={96}
      rows={[
        ["Denial happens when someone", "refuses to accept reality.", M[0].c],
        ["Projection happens when someone", "puts their own feelings onto someone else.", M[1].c],
        ["Rationalization happens when someone", "makes excuses to justify their behavior.", M[2].c],
        ["Displacement happens when someone", "redirects emotions to a safer target.", M[3].c],
        ["Repression happens when the mind", "keeps painful thoughts out of awareness.", M[4].c],
        ["Sublimation happens when someone", "turns difficult impulses into productive activities.", M[5].c],
      ]}
    />
  </>
);

const Final = (
  <>
    <Head>Final question</Head>
    <At x={64} y={104} w={832}>
      <h2 className="tl-h2" style={{ fontSize: 46, lineHeight: 1.1 }}>Why do you think the human mind needs defense mechanisms?</h2>
    </At>
    <OneAnswer x={64} y={250}>
      They protect us from feelings that are too painful to face all at once, like guilt, shame or fear. They help in the short term, but if we use them too much, they stop us from facing reality.
    </OneAnswer>
    <At x={64} y={420} style={{ display: "flex", gap: 12, alignItems: "center" }}>
      <span className="tl-pop">Lesson complete</span>
      <button type="button" className="tl-btn tl-pill" style={{ background: "#fff", cursor: "pointer" }} onClick={() => window.close()}>Close</button>
    </At>
  </>
);

const SLIDES = [
  Cover,
  Hook,
  Define,
  Part1Qs,
  ...M.flatMap((m, i) => [learn(m, i + 1), questions(m), check(m)]),
  Compare,
  Distinctions,
  ...CASES.map((c, i) => detective(c, i + 1)),
  FollowUp,
  Review,
  Final,
];

export default function ThinkLabDefenseMechanisms() {
  return <ThinkLabPlayer title={TITLE} slides={SLIDES} />;
}
