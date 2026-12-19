// What the Trial class in the Sentenco player shows: the Feedback slides for the student. The slides are in English; the Hebrew or Polish translation shows next to it when the teacher asks for it. Based on the I-Fal "Trial class flow" page.

export const LANGS = [["he", "עברית", "HE"], ["pl", "Polski", "PL"]];

const T = {
  en: {
    fb: "Your feedback", well: "What you did well", improve: "What you need to improve on",
    rate: "On a scale of 1 to 10, how would you rate our class?", top: "10 is the highest",
    better: "What could be better?", any: "Please share any suggestions.",
    about: "About I-Fal",
    info: [["Flexible time", "Choose your class times with our booking system."], ["25 minutes", "Each regular class lasts 25 minutes."],
      ["A report every time", "You get a session report after every class."], ["Lessons you choose", "Pick what you like. Most lessons are open conversations."]],
    bye: "Thank you!", see: "It was great to meet you. See you soon!",
  },
  he: {
    fb: "המשוב שלך", well: "מה הלך מצוין", improve: "מה כדאי לשפר",
    rate: "בסולם מ-1 עד 10, איזה ציון תתנו לשיעור שלנו?", top: "10 הוא הציון הגבוה ביותר",
    better: "מה אפשר לשפר? נשמח לשמוע כל הצעה.",
    about: "על I-Fal",
    info: [["שעות גמישות", "בוחרים את שעות השיעורים במערכת ההזמנות שלנו."], ["25 דקות", "כל שיעור רגיל נמשך 25 דקות."],
      ["דוח בכל פעם", "אחרי כל שיעור מקבלים דוח שיעור."], ["שיעורים לבחירתכם", "בוחרים מה שאוהבים. רוב השיעורים הם שיחה חופשית."]],
    bye: "תודה רבה!", see: "היה נעים מאוד להכיר. להתראות בקרוב!",
  },
  pl: {
    fb: "Twoja informacja zwrotna", well: "Co poszło Ci świetnie", improve: "Co warto poprawić",
    rate: "W skali od 1 do 10, jak oceniasz naszą lekcję?", top: "10 to najwyższa ocena",
    better: "Co możemy poprawić? Chętnie poznamy każdą sugestię.",
    about: "O I-Fal",
    info: [["Elastyczne godziny", "Wybierasz terminy lekcji w naszym systemie rezerwacji."], ["25 minut", "Każda zwykła lekcja trwa 25 minut."],
      ["Raport za każdym razem", "Po każdej lekcji dostajesz raport z zajęć."], ["Lekcje do wyboru", "Wybierasz to, co lubisz. Większość lekcji to swobodne rozmowy."]],
    bye: "Dziękujemy!", see: "Miło było Cię poznać. Do zobaczenia wkrótce!",
  },
};
// The folders of trial lessons, by I-Fal level. Kids and teens share one set. The first rule that fits decides, so the
// order here matters. "always" folders show even when they are empty. Each has three pictures: public/trial/folders/.
export const WHO = [["kids", "Kids & Teens"], ["adults", "Adults"]];
const LEVELS = [["Pre-Beginner", /pre[- ]?beginner/i, "pre"], ["Beginner", /beginner|elementary|\bA[12]\b/i, "beginner"],
  ["Intermediate", /intermediate|\bB[12]\b/i, "intermediate"], ["Advanced", /advanced|\bC[12]\b/i, "advanced"], ["Other", /(?:)/, ""]];
export function folders(lessons, who) {
  const mine = lessons.filter((t) => !t.who || (t.who === "Adults") === (who === "adults"));
  const at = (t) => LEVELS.findIndex(([, rule]) => rule.test(t.level));
  return LEVELS.map(([name, , pic], i) => {
    const list = mine.filter((t) => at(t) === i), level = list[0]?.level;
    // "Upper-Beginner" goes on the folder when every lesson in it has that level.
    return { name: level && list.every((t) => t.level === level) ? level : name, list, always: i < (who === "adults" ? 4 : 3),
      pics: pic && (who === "adults" || i < 3) ? [1, 2, 3].map((n) => `/trial/folders/${who}-${pic}-${n}.jpg`) : [] };
  }).filter((f) => f.always || f.list.length);
}
const ICONS = ["calendar_month", "schedule", "assignment", "forum"];

// One Feedback slide as HTML: a panel in the theme's color on the left, the student's part on the right. With lang, the
// translation shows too. It never changes the height of anything above a writing box, so the writing stays in its place.
export const SLIDES = 5;
export function slide(n, lang, rated) {
  const t = T.en, o = T[lang], tr = (x) => (o ? `<em class="tr" lang="${lang}" dir="${lang === "he" ? "rtl" : "ltr"}">${x(o)}</em>` : "");
  const pic = (name) => `<div class="arch"><img src="/trial/${name}.jpg" alt="" draggable="false" decoding="sync"></div>`;
  const page = (title, under, foot, body) => `<aside>${title ? `<h2>${title}</h2>` : ""}${under}${foot}</aside><div class="body">${body}</div>`;
  const box = (title, under) => `<div class="box"><h3>${title}${under}</h3></div>`;
  return [
    () => page(t.fb, tr((x) => x.fb), pic("happy"), box(t.well, tr((x) => x.well)) + box(t.improve, tr((x) => x.improve))),
    () => page(t.rate, tr((x) => x.rate), `<div class="arch score" data-score>${rated || "?"}</div>`,
      `<div class="rate">${Array.from({ length: 10 }, (_, i) => `<button data-rate="${i + 1}" aria-label="${i + 1} out of 10" aria-pressed="${rated === i + 1}"></button>`).join("")}</div><p>${t.top}</p>${tr((x) => x.top)}`),
    () => page(t.better, tr((x) => x.better), pic("message"), box(t.any, "")),
    () => page(t.about, tr((x) => x.about), pic("teacher"),
      `<div class="info">${t.info.map(([a, b], i) => `<div><i aria-hidden="true">${ICONS[i]}</i><section><b>${a}</b><span>${b}</span></section>${tr((x) => `<b>${x.info[i][0]}</b><span>${x.info[i][1]}</span>`)}</div>`).join("")}</div>`),
    () => page("", "", pic("hi"), `<h1>${t.bye}</h1><p>${t.see}</p>${tr((x) => `${x.bye} ${x.see}`)}`),
  ][n]();
}
