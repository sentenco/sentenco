// What the Trial class in the Sentenco player shows: a reminder for the teacher, and the Feedback slides for the
// student. The slides are in English; the Hebrew or Polish translation shows next to it when the teacher asks for it. Based on the I-Fal "Trial class flow" page.

export const LANGS = [["he", "עברית", "HE"], ["pl", "Polski", "PL"]];

export const BEFORE = "Before class: read the student's profile, check your sound, camera and internet, and start recording. Keep the recording for three days.";

const T = {
  en: {
    fb: "Your feedback", well: "What you did well",
    rate: "On a scale of 1 to 10, how would you rate our class?", top: "10 is the highest",
    better: "What could be better?", any: "Please share any suggestions.",
    about: "About I-Fal",
    info: [["Flexible time", "Choose your class times with our booking system."], ["25 minutes", "Each regular class lasts 25 minutes."],
      ["A report every time", "You get a session report after every class."], ["Lessons you choose", "Pick what you like. Most lessons are open conversations."]],
    bye: "Thank you!", see: "It was great to meet you. See you soon!",
  },
  he: {
    fb: "המשוב שלך", well: "מה הלך מצוין",
    rate: "בסולם מ-1 עד 10, איזה ציון תתנו לשיעור שלנו?", top: "10 הוא הציון הגבוה ביותר",
    better: "מה אפשר לשפר? נשמח לשמוע כל הצעה.",
    about: "על I-Fal",
    info: [["שעות גמישות", "בוחרים את שעות השיעורים במערכת ההזמנות שלנו."], ["25 דקות", "כל שיעור רגיל נמשך 25 דקות."],
      ["דוח בכל פעם", "אחרי כל שיעור מקבלים דוח שיעור."], ["שיעורים לבחירתכם", "בוחרים מה שאוהבים. רוב השיעורים הם שיחה חופשית."]],
    bye: "תודה רבה!", see: "היה נעים מאוד להכיר. להתראות בקרוב!",
  },
  pl: {
    fb: "Twoja informacja zwrotna", well: "Co poszło Ci świetnie",
    rate: "W skali od 1 do 10, jak oceniasz naszą lekcję?", top: "10 to najwyższa ocena",
    better: "Co możemy poprawić? Chętnie poznamy każdą sugestię.",
    about: "O I-Fal",
    info: [["Elastyczne godziny", "Wybierasz terminy lekcji w naszym systemie rezerwacji."], ["25 minut", "Każda zwykła lekcja trwa 25 minut."],
      ["Raport za każdym razem", "Po każdej lekcji dostajesz raport z zajęć."], ["Lekcje do wyboru", "Wybierasz to, co lubisz. Większość lekcji to swobodne rozmowy."]],
    bye: "Dziękujemy!", see: "Miło było Cię poznać. Do zobaczenia wkrótce!",
  },
};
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
    () => page(t.fb, tr((x) => x.fb), pic("happy"), box(t.well, tr((x) => x.well))),
    () => page(t.rate, tr((x) => x.rate), `<div class="arch score" data-score>${rated || "?"}</div>`,
      `<div class="rate">${Array.from({ length: 10 }, (_, i) => `<button data-rate="${i + 1}" aria-label="${i + 1} out of 10" aria-pressed="${rated === i + 1}"></button>`).join("")}</div><p>${t.top}</p>${tr((x) => x.top)}`),
    () => page(t.better, tr((x) => x.better), pic("message"), box(t.any, "")),
    () => page(t.about, tr((x) => x.about), pic("teacher"),
      `<div class="info">${t.info.map(([a, b], i) => `<div><i aria-hidden="true">${ICONS[i]}</i><section><b>${a}</b><span>${b}</span></section>${tr((x) => `<b>${x.info[i][0]}</b><span>${x.info[i][1]}</span>`)}</div>`).join("")}</div>`),
    () => page("", "", pic("hi"), `<h1>${t.bye}</h1><p>${t.see}</p>${tr((x) => `${x.bye} ${x.see}`)}`),
  ][n]();
}
