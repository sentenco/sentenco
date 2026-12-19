// What the Trial class in the Sentenco player shows: a reminder for the teacher, and the Feedback slides for the
// student in English, Hebrew and Polish. Based on the I-Fal "Trial class flow" page.

export const LANGS = [["en", "English", "EN"], ["he", "עברית", "HE"], ["pl", "Polski", "PL"]];

export const BEFORE = "Before class: read the student's profile, check your sound, camera and internet, and start recording. Keep the recording for three days.";

const T = {
  en: {
    well: "What you did well", words: "New words and corrections",
    rate: "On a scale of 1 to 10, how would you rate our class?", top: "10 is the highest",
    better: "What could be better? Please share any suggestions.",
    about: "About I-Fal",
    info: [["Flexible time", "Choose your class times with our booking system."], ["25 minutes", "Each regular class lasts 25 minutes."],
      ["A report every time", "You get a session report after every class."], ["Lessons you choose", "Pick what you like. Most lessons are open conversations."]],
    bye: "Thank you!", see: "It was great to meet you. See you soon!",
  },
  he: {
    well: "מה הלך מצוין", words: "מילים חדשות ותיקונים",
    rate: "בסולם מ-1 עד 10, איזה ציון תתנו לשיעור שלנו?", top: "10 הוא הציון הגבוה ביותר",
    better: "מה אפשר לשפר? נשמח לשמוע כל הצעה.",
    about: "על I-Fal",
    info: [["שעות גמישות", "בוחרים את שעות השיעורים במערכת ההזמנות שלנו."], ["25 דקות", "כל שיעור רגיל נמשך 25 דקות."],
      ["דוח בכל פעם", "אחרי כל שיעור מקבלים דוח שיעור."], ["שיעורים לבחירתכם", "בוחרים מה שאוהבים. רוב השיעורים הם שיחה חופשית."]],
    bye: "תודה רבה!", see: "היה נעים מאוד להכיר. להתראות בקרוב!",
  },
  pl: {
    well: "Co poszło Ci świetnie", words: "Nowe słowa i poprawki",
    rate: "W skali od 1 do 10, jak oceniasz naszą lekcję?", top: "10 to najwyższa ocena",
    better: "Co możemy poprawić? Chętnie poznamy każdą sugestię.",
    about: "O I-Fal",
    info: [["Elastyczne godziny", "Wybierasz terminy lekcji w naszym systemie rezerwacji."], ["25 minut", "Każda zwykła lekcja trwa 25 minut."],
      ["Raport za każdym razem", "Po każdej lekcji dostajesz raport z zajęć."], ["Lekcje do wyboru", "Wybierasz to, co lubisz. Większość lekcji to swobodne rozmowy."]],
    bye: "Dziękujemy!", see: "Miło było Cię poznać. Do zobaczenia wkrótce!",
  },
};
const ICONS = ["calendar_month", "schedule", "assignment", "forum"];

// One Feedback slide as HTML. The writing boxes keep the same place in every language, so writing never ends up in the wrong box.
export const SLIDES = 5;
export function slide(n, lang, rated) {
  const t = T[lang] || T.en;
  return [
    () => `<h2>${t.well}</h2><div class="room"></div><h2>${t.words}</h2><div class="room big"></div>`,
    () => `<h2 class="mid">${t.rate}</h2><div class="rate" dir="ltr">${Array.from({ length: 10 }, (_, i) => `<button data-rate="${i + 1}" aria-pressed="${rated === i + 1}">${i + 1}</button>`).join("")}</div><p>${t.top}</p>`,
    () => `<h2>${t.better}</h2><div class="room big"></div>`,
    () => `<h2 class="mid">${t.about}</h2><div class="info">${t.info.map(([a, b], i) => `<div><i aria-hidden="true">${ICONS[i]}</i><b>${a}</b><span>${b}</span></div>`).join("")}</div>`,
    () => `<h1>${t.bye}</h1><p>${t.see}</p>`,
  ][n]();
}
// Only these slides are centered from top to bottom.
export const CENTERED = [1, 3, 4];
