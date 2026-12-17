import { useState } from "react";
import { ThinkLabPlayer, Logo, TL, At, Pill, Pic, Reveal, OneAnswer, Choice } from "./thinkLabKit.jsx";

// Think Lab for Eitan: Correlation vs Causation (B1-B2, about 25 minutes).
// From the teacher's draft "The False Connection Detective", written the Think Lab way: short slides, one
// definition and example per idea, two thinking questions each (model answers on click). The detective round
// uses four answers (causation, third variable, reverse causation, coincidence) with fresh cases so every case
// has exactly one right answer. Gap-fill review and recall questions were left out.
// Pictures go in public/think-lab/correlation/ (labelled slots show until they exist).

const TITLE = "Correlation vs Causation";
const IMG = "/think-lab/correlation";

const Head = ({ children, c, y = 40 }) => (
  <At x={64} y={y} style={{ display: "flex", alignItems: "center", gap: 10 }}><Logo /><Pill c={c}>{children}</Pill></At>
);

const Hl = ({ c = TL.yellow, children }) => (
  <span style={{ background: c, borderRadius: 999, padding: "0 10px" }}>{children}</span>
);

// One idea: pill, name, slogan, one-line meaning, one example, picture.
const Learn = ({ pill, c, name, gimmick, def, example, pic, label, extra }) => (
  <>
    <Head c={c}>{pill}</Head>
    <At x={64} y={96}><h2 className="tl-h2">{name}</h2></At>
    <At x={64} y={168}>
      <span className="tl-pill" style={{ background: "#fff", fontSize: 19, padding: "9px 20px", borderRadius: "999px 999px 999px 8px" }}>"{gimmick}"</span>
    </At>
    <At x={64} y={228} w={540} style={{ fontSize: 24, fontWeight: 600, lineHeight: 1.3 }}>{def}</At>
    <At x={64} y={extra ? 296 : 322} w={540} className="tl-clay" style={{ padding: "16px 24px", fontSize: 19, fontWeight: 500, lineHeight: 1.4 }}>{example}</At>
    {extra}
    <Pic src={`${IMG}/${pic}.jpg`} label={label} x={646} y={110} size={250} />
  </>
);

const Think = ({ title, c, items }) => (
  <>
    <Head c={c}>{title}</Head>
    <Reveal big y={110} ansY={330} items={items} color={c} />
  </>
);

/* ---------- Opening ---------- */

const Cover = (
  <>
    <At x={64} y={70} style={{ display: "flex", alignItems: "center", gap: 10 }}><Logo /><Pill>Think Lab</Pill></At>
    <At x={64} y={132} w={600}>
      <h1 className="tl-h1" style={{ fontSize: 70 }}>Correlation vs Causation</h1>
      <div className="tl-sub" style={{ marginTop: 16 }}>The false connection detective</div>
    </At>
    <At x={64} y={364} w={560} style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
      {[["Correlation", TL.blue], ["Causation", TL.pink], ["Third variable", TL.mint], ["Reverse causation", TL.yellow], ["Coincidence", TL.lilac]].map(([t, c]) => (
        <Pill key={t} c={c} style={{ fontSize: 17, padding: "10px 18px" }}>{t}</Pill>
      ))}
    </At>
    <Pic src={`${IMG}/cover.jpg`} label="detective with a magnifying glass" x={636} y={110} size={260} />
  </>
);

const Hook = (
  <>
    <Head>Warm-up · A suspicious connection</Head>
    <At x={64} y={108} w={540} style={{ fontSize: 22, fontWeight: 500, color: TL.soft, lineHeight: 1.4 }}>
      Every summer, ice cream sales go up. The number of drownings goes up too. Someone says:
    </At>
    <At x={64} y={196} w={540}>
      <div className="tl-clay" style={{ padding: "22px 28px", borderRadius: "30px 30px 30px 8px", fontSize: 28, fontWeight: 600, lineHeight: 1.3 }}>
        "Eating ice cream <Hl c={TL.pink}>causes</Hl> drowning!"
      </div>
    </At>
    <OneAnswer x={64} y={350} w={540} label="What's really going on?">
      <b>Hot weather.</b> When it's hot, more people buy ice cream and more people go swimming. The heat drives both.
    </OneAnswer>
    <Pic src={`${IMG}/hook.jpg`} label="ice cream on a sunny beach" x={646} y={110} size={250} />
  </>
);

const HookThink = (
  <Think
    title="Think about it"
    items={[
      ["Why do people jump so quickly to \"A causes B\"?", "Our brains love simple stories. A cause feels like an explanation, so we grab the first one that fits."],
      ["Why does it matter if we get the cause wrong?", "Wrong cause, wrong solution. Banning ice cream would not save one swimmer. Teaching swimming and adding lifeguards would."],
    ]}
  />
);

/* ---------- Correlation ---------- */

const Correlation = (
  <Learn
    pill="Idea 1 of 2" c={TL.blue} name="Correlation" gimmick="Two things moving together"
    def="Two things change together."
    example={<>More hours of study, <Hl c={TL.blue}>higher</Hl> exam scores.</>}
    extra={
      <At x={64} y={392} w={580} style={{ display: "flex", gap: 8 }}>
        {["Positive: same way", "Negative: opposite", "None: no pattern"].map((x) => (
          <Pill key={x} c="#fff" style={{ fontSize: 15, padding: "8px 14px" }}>{x}</Pill>
        ))}
      </At>
    }
    pic="correlation" label="two balloons rising together"
  />
);

const TYPES = [
  ["More hours of gaming, less time for homework.", 1],
  ["The hotter the day, the more cold drinks a shop sells.", 0],
  ["Your shoe size and your exam score.", 2],
];

function WhichType() {
  const [pick, setPick] = useState({});
  const opts = [["Positive", TL.blue], ["Negative", TL.pink], ["None", TL.mist]];
  return (
    <>
      <Head c={TL.blue}>Positive, negative or none?</Head>
      <At x={64} y={104} w={832} style={{ display: "grid", gap: 14 }}>
        {TYPES.map(([t, ok], i) => (
          <div key={i} className="tl-clay" style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 18px 14px 26px" }}>
            <span style={{ flex: 1, fontSize: 21, fontWeight: 500, lineHeight: 1.3 }}>{t}</span>
            {opts.map(([o, c], j) => {
              const tried = (pick[i] || []).includes(j);
              const on = tried && j === ok;
              return (
                <button
                  key={o}
                  type="button"
                  className={`tl-btn tl-opt ${on ? "on" : tried ? "no" : ""}`}
                  style={{ "--c": c, height: 46, fontSize: 16, minWidth: 108, flex: "none" }}
                  onClick={() => setPick((p) => ({ ...p, [i]: [...(p[i] || []), j] }))}
                >{o}</button>
              );
            })}
          </div>
        ))}
      </At>
    </>
  );
}

/* ---------- Causation ---------- */

const Causation = (
  <Learn
    pill="Idea 2 of 2" c={TL.pink} name="Causation" gimmick="One thing makes another happen"
    def="A change in one thing directly produces a change in the other."
    example={<>You push a glass off the table. It falls <Hl c={TL.pink}>because</Hl> you pushed it.</>}
    pic="causation" label="glass falling off a table"
  />
);

const BothThink = (
  <Think
    title="Correlation vs causation · Think about it"
    c={TL.pink}
    items={[
      ["Every cause and effect is also a correlation. Why isn't every correlation a cause and effect?", "If A causes B, they will move together. But things can move together for other reasons: a hidden factor, the wrong direction, or pure chance."],
      ["Why should researchers test before saying \"A causes B\"?", "Because a wrong cause leads to wrong decisions, wasted money, even harm. Tests rule out the other explanations."],
    ]}
  />
);

/* ---------- The big rule ---------- */

const BigRule = (
  <>
    <Head>The big rule</Head>
    <At x={64} y={104} w={832} style={{ textAlign: "center" }}>
      <h2 className="tl-h2" style={{ fontSize: 56 }}>Correlation <Hl c={TL.pink}>≠</Hl> causation</h2>
    </At>
    <At x={124} y={210} w={712} className="tl-clay" style={{ padding: "22px 30px", fontSize: 24, fontWeight: 500, lineHeight: 1.4, textAlign: "center" }}>
      People who carry umbrellas get wet more often. Do umbrellas make you wet?
    </At>
    <OneAnswer x={124} y={360} w={712} label="What's the real reason?">
      <b>Rain.</b> Rain makes people carry umbrellas, and rain makes people wet. The umbrella causes nothing.
    </OneAnswer>
  </>
);

/* ---------- Three traps ---------- */

const Third = (
  <Learn
    pill="Trap 1 of 3" c={TL.mint} name="Third variable" gimmick="The hidden third character"
    def="A hidden factor causes both things, so they seem connected."
    example={<>People who sleep longer concentrate better. But <Hl c={TL.mint}>good health</Hl> could cause both.</>}
    pic="third-variable" label="puppet master moving two puppets"
  />
);

const ThirdThink = (
  <Think
    title="Third variable · Think about it"
    c={TL.mint}
    items={[
      ["Kids who eat breakfast get better grades. What hidden factor could explain both?", "Family routine. Families that make breakfast may also help with homework and set bedtimes. Money, sleep and stress could play a part too."],
      ["How could you check if breakfast itself makes a difference?", "Compare kids from similar families, or test it: give one group breakfast for a month and not the other, then compare."],
    ]}
  />
);

const Reverse = (
  <Learn
    pill="Trap 2 of 3" c={TL.yellow} name="Reverse causation" gimmick="Which came first?"
    def="We think A causes B, but really B causes A."
    example={<>Stressed people drink more coffee. Does coffee cause stress, or do <Hl>stressed people need coffee</Hl>?</>}
    pic="reverse-causation" label="chicken and egg"
  />
);

const ReverseThink = (
  <Think
    title="Reverse causation · Think about it"
    c={TL.yellow}
    items={[
      ["How could you find out which came first: the stress or the coffee?", "Follow the same people over time. Did the stress start before they drank more coffee, or after?"],
      ["Happy people exercise more. Does exercise make you happy, or do happy people exercise?", "It can go both ways. Exercise lifts your mood, and people in a good mood have more energy to exercise."],
    ]}
  />
);

const Coincidence = (
  <Learn
    pill="Trap 3 of 3" c={TL.lilac} name="Coincidence" gimmick="They match, but they're not connected"
    def="Two things happen together by chance. There is no real link."
    example={<>He wore his blue shirt and got good news. Now he calls it his <Hl c={TL.lilac}>lucky shirt</Hl>.</>}
    pic="coincidence" label="pair of lucky socks"
  />
);

const CoincidenceThink = (
  <Think
    title="Coincidence · Think about it"
    c={TL.lilac}
    items={[
      ["Why do our brains find patterns that aren't really there?", "Spotting patterns helped humans survive. Thinking a bush hides a lion when it doesn't is safer than missing a real lion."],
      ["Your lucky shirt \"worked\" three times. What would you need to really believe it?", "Many more tests, and counting the times it didn't work. We remember the hits and forget the misses."],
    ]}
  />
);

/* ---------- Test it ---------- */

const TERMS = [
  ["Independent variable", "what you change (the method)", TL.yellow],
  ["Dependent variable", "what you measure (the scores)", TL.mint],
  ["Experimental group", "gets the new thing (Group B)", TL.pink],
  ["Control group", "for comparison (Group A)", TL.blue],
];

const TestIt = (
  <>
    <Head>How scientists test it</Head>
    <At x={64} y={100} w={832} style={{ fontSize: 22, fontWeight: 600 }}>Does a new teaching method improve exam scores?</At>
    <At x={64} y={146} w={832} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
      <div className="tl-clay" style={{ padding: "14px 22px", fontSize: 19, fontWeight: 500 }}><b>Group A</b> · the usual method</div>
      <div className="tl-clay" style={{ padding: "14px 22px", fontSize: 19, fontWeight: 500 }}><b>Group B</b> · the new method</div>
    </At>
    <At x={64} y={222} w={832} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
      {TERMS.map(([t, d, c]) => (
        <div key={t} style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 17, fontWeight: 500 }}>
          <Pill c={c} style={{ boxShadow: "none", fontSize: 15, padding: "7px 14px" }}>{t}</Pill>
          <span>{d}</span>
        </div>
      ))}
    </At>
    <OneAnswer x={64} y={340} label="Why do we need Group A at all?">
      Without a group to compare with, you can't tell if scores went up because of the method or for another reason, like an easier exam.
    </OneAnswer>
  </>
);

/* ---------- Detective ---------- */

const OPTS = [["Causation", TL.pink], ["Third variable", TL.mint], ["Reverse causation", TL.yellow], ["Coincidence", TL.lilac]];

const CASES = [
  ["The more firefighters at a fire, the more damage. So firefighters cause damage.", 1, "The size of the fire. Big fires bring more firefighters and cause more damage."],
  ["People who take more painkillers report more pain. So painkillers cause pain.", 2, "It's the other way round. People in more pain take more painkillers."],
  ["Kids with bigger feet are better readers.", 1, "Age. Older kids have bigger feet and read better."],
  ["She wore her lucky socks and won the race. Now she wears them to every race.", 3, "The socks and the win just happened together. Training won the race."],
  ["One group took a new medicine, another took a sugar pill. Only the medicine group got better.", 0, "A fair test with a control group. This is real evidence of cause and effect."],
  ["Stressed people drink more coffee. So coffee is what made them stressed.", 2, "Stress may come first. Stressed people reach for coffee to keep going."],
];

const detective = ([text, ok, why], n) => (
  <>
    <Head>Detective {n} / {CASES.length} · What's going on?</Head>
    <At x={64} y={100} w={832} className="tl-clay" style={{ padding: "24px 32px", fontSize: 24, fontWeight: 500, lineHeight: 1.4, minHeight: 124, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      {text}
    </At>
    <Choice y={256} cols={2} options={OPTS} correct={ok} why={<><b>{OPTS[ok][0]}.</b> {why}</>} popY={404} />
  </>
);

/* ---------- Final ---------- */

const Challenge = (
  <>
    <Head>Final challenge · You are the researcher</Head>
    <At x={64} y={94} w={832} style={{ fontSize: 20, fontWeight: 500, color: TL.soft }}>Students who use their phones more get lower grades. Your team wants to publish:</At>
    <At x={64} y={130} w={832} className="tl-clay" style={{ padding: "14px 28px", fontSize: 25, fontWeight: 600, textAlign: "center" }}>
      "Smartphones <Hl c={TL.pink}>cause</Hl> lower grades."
    </At>
    <Reveal
      big
      y={208}
      ansY={390}
      items={[
        ["Why might this conclusion be wrong?", "A third variable (sleep, motivation, stress) could drive both. Or reverse: students who struggle may escape to their phones."],
        ["How would you test it properly?", "Two similar groups. One puts phones away during study time for a month, the other doesn't. Then compare grades."],
      ]}
    />
  </>
);

const Final = (
  <>
    <Head>Take it with you</Head>
    <At x={64} y={120} w={832}>
      <h2 className="tl-h2" style={{ fontSize: 50, lineHeight: 1.1 }}>Are these two things really connected, or are we just assuming?</h2>
    </At>
    <OneAnswer x={64} y={290} label="Remember">
      Before you believe "A causes B", check three things: a hidden third factor, the direction, and chance. Then look for a fair test.
    </OneAnswer>
    <At x={64} y={430}><span className="tl-pop">Lesson complete</span></At>
  </>
);

const SLIDES = [
  Cover,
  Hook,
  HookThink,
  Correlation,
  <WhichType />,
  Causation,
  BothThink,
  BigRule,
  Third,
  ThirdThink,
  Reverse,
  ReverseThink,
  Coincidence,
  CoincidenceThink,
  TestIt,
  ...CASES.map((c, i) => detective(c, i + 1)),
  Challenge,
  Final,
];

export default function ThinkLabCorrelation() {
  return <ThinkLabPlayer title={TITLE} slides={SLIDES} />;
}
