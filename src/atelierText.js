// "The bias cut" -> "the bias cut", for using a title in the middle of a sentence.
export const lower = (t) => (t ? t[0].toLowerCase() + t.slice(1) : "");
