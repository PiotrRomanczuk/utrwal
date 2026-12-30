import type { Spec } from "./tournament-specs";

// sourceMustMatch runs on normalizeAnswer() output, so contractions are written out ("did not").
/**
 * Night batch specs (answer-first): answers and rules written by hand, the model only writes the context.
 * Topics rotate over the CKE thematic areas so the same spec never repeats one stock situation.
 */
export const CKE_TOPICS = [
  "people and appearance", "home and housing", "school and education", "work and careers", "family and social life",
  "food and cooking", "shopping and services", "travel and tourism", "culture and the arts", "sport and fitness",
  "health and medicine", "science and technology", "the natural world and climate", "the state, society and the law",
];

type WordformRow = [unitId: string, base: string, answer: string, pos: string, rule: string, also?: string[]];
const WORDFORMS: WordformRow[] = [
  ["S1", "PUBLIC", "publicly", "adverb", "Przysłówek od public to publicly (wyjątek: nie publically)."],
  ["S1", "ACCIDENT", "accidentally", "adverb", "accident → accidental → accidentally (-al + -ly)."],
  ["S1", "DRAMA", "dramatically", "adverb", "drama → dramatic → dramatically (po -ic dochodzi -ally)."],
  ["S1", "SURPRISE", "surprisingly", "adverb (comment on the whole sentence)", "surprise → surprising → surprisingly; często na początku zdania."],
  ["S2", "DECIDE", "decision", "noun", "decide → decision (-de → -sion)."],
  ["S2", "PERSUADE", "persuasion", "noun", "persuade → persuasion (-de → -sion)."],
  ["S2", "CURIOUS", "curiosity", "noun", "curious → curiosity (-ous → -osity)."],
  ["S2", "ANXIOUS", "anxiety", "noun", "anxious → anxiety (nieregularna zmiana)."],
  ["S2", "BEHAVE", "behaviour", "noun", "behave → behaviour (BrE), behavior (AmE).", ["behavior"]],
  ["S2", "FREE", "freedom", "noun", "free → freedom (-dom)."],
  ["S3", "RELY", "reliable", "adjective", "rely → reliable (-y → -i + -able)."],
  ["S3", "AFFORD", "affordable", "adjective", "afford → affordable (-able = możliwy do)."],
  ["S3", "BENEFIT", "beneficial", "adjective", "benefit → beneficial (-it → -icial)."],
  ["S3", "CONVENIENCE", "inconvenient", "NEGATIVE adjective (the context must clearly show a problem)", "convenience → convenient → inconvenient (przeczenie in-)."],
  ["S3", "PATIENCE", "impatient", "NEGATIVE adjective (the context must clearly show a lack of patience)", "patience → patient → impatient (przed p przeczenie im-)."],
  ["S4", "WIDE", "widen", "verb in the base form (after to or a modal)", "wide → widen (-en = czynić jakimś)."],
  ["S4", "STRONG", "strengthen", "verb in the base form (after to or a modal)", "strong → strength → strengthen."],
  ["S4", "MODERN", "modernise", "verb in the base form (after to or a modal)", "modern → modernise (BrE) / modernize (AmE).", ["modernize"]],
  ["S4", "DANGER", "endanger", "verb in the base form (after to or a modal)", "danger → endanger (prefiks en- = narażać na)."],
  ["S4", "COURAGE", "encourage", "verb in the base form (after to or a modal)", "courage → encourage (en- + rzeczownik)."],
];

type TransformRow = [unitId: string, keyword: string, answer: string, source: string, rule: string, also?: string[], mustMatch?: string];
const TRANSFORMS: TransformRow[] = [
  ["G1", "MUST", "must have forgotten", "a sentence saying the speaker is sure someone forgot something (I'm sure she forgot ...)", "must have + III forma = na pewno (wniosek o przeszłości).", [], "\\bsure\\b"],
  ["G1", "CAN'T", "can't have seen", "a sentence saying it is impossible that someone saw something (It's impossible that he saw ...)", "can't have + III forma = niemożliwe, żeby (przeszłość).", ["cannot have seen", "couldn't have seen"], "\\bimpossible\\b"],
  ["G1", "NEEDN'T", "needn't have bought", "a sentence saying it wasn't necessary for someone to buy something, but they bought it", "needn't have + III forma = niepotrzebnie coś zrobiłeś (a zrobiłeś).", ["need not have bought"], "\\bnecessary\\b"],
  ["G1", "SHOULD", "should have booked", "a sentence saying it was a mistake that someone didn't book something", "should have + III forma = powinieneś był (krytyka przeszłości).", [], "\\bmistake\\b"],
  ["G2", "WISH", "wish i had studied", "a sentence where the speaker says they regret not studying harder", "wish + past perfect = żal o przeszłość.", ["wish i'd studied"], "\\bregret\\b"],
  ["G2", "RATHER", "would rather you didn't", "a sentence: the speaker would prefer the listener not to do something (I'd prefer you not to ...)", "would rather + osoba + past simple = wolałbym, żebyś.", ["'d rather you didn't", "would rather you did not"], "\\bprefer\\b"],
  ["G2", "TIME", "high time you went", "a sentence telling someone they should go somewhere now because it's late", "it's high time + past simple = najwyższy czas, żebyś.", [], "\\bshould\\b"],
  ["G3", "UNLESS", "unless you hurry", "a sentence: if the listener doesn't hurry, something bad will happen", "unless = if ... not; po unless czasownik twierdzący.", [], "\\bif you do not hurry\\b"],
  ["G3", "WOULD", "would have helped", "a sentence: the speaker didn't help because they were busy (past)", "III tryb: would have + III forma = pomógłbym (ale nie pomogłem).", [], "\\bdid not help\\b"],
  ["G3", "HAD", "had known", "a sentence: the speaker didn't know something, so they didn't do something (past)", "If + past perfect (had known) w III trybie warunkowym.", [], "\\bdid not know\\b"],
  ["G4", "BEING", "is being built", "an active present continuous sentence: they are building something now", "Strona bierna present continuous: is/are being + III forma.", ["are being built"], "\\bare building\\b"],
  ["G4", "BELIEVED", "is believed to be", "a sentence beginning: People believe that <someone/something> is ...", "Konstrukcja bierna: podmiot + is believed + to be.", ["are believed to be"], "\\bpeople believe that\\b"],
  ["G4", "HAVING", "are having our house painted", "an active present continuous sentence: someone (a company/painters) is painting our house", "have something done w present continuous: are having + obiekt + III forma.", [], "\\bpainting our house\\b"],
  ["G5", "ACCUSED", "accused him of stealing", "a direct-speech sentence: \"You stole my ...!\" she said to him", "accuse somebody of + -ing.", ["accused him of having stolen"], "\\bstole\\b"],
  ["G5", "DENIED", "denied taking", "a direct-speech sentence: \"I didn't take the ...,\" he said", "deny + -ing (bez that i bez not).", ["denied having taken"], "\\bdid not take\\b"],
  ["G5", "SUGGESTED", "suggested going", "a direct-speech sentence: \"Let's go to ...,\" said someone", "suggest + -ing (nie: suggest to go).", ["suggested that we go", "suggested that we should go"], "\\blet's go\\b"],
  ["G6", "MANAGED", "managed to finish", "a sentence: despite problems, someone succeeded in finishing something", "manage + to + bezokolicznik = zdołać.", [], "\\bsucceeded in finishing\\b"],
  ["G6", "USED", "am used to working", "a sentence: the speaker says they are accustomed to working at a certain time or place", "be used to + -ing = być przyzwyczajonym.", ["'m used to working"], "\\baccustomed to working\\b"],
  ["G6", "AVOID", "avoid making", "a sentence advising someone not to make a certain mistake (Try not to make ...)", "avoid + -ing.", [], "\\bnot to make\\b"],
  ["G7", "DESPITE", "despite feeling", "a sentence with although: Although she felt tired, she ...", "despite + -ing / rzeczownik (nie: despite she felt).", ["despite the fact that she felt"], "\\balthough she felt\\b"],
];

export const NIGHT_SPECS: Spec[] = [
  ...WORDFORMS.map(([unitId, base, answer, pos, rule, also = []], i): Spec => ({
    id: `wf-${base.toLowerCase()}`, unitId, format: "wordform", baseWord: base, answer, alsoAccepted: also,
    brief: `The gap needs the ${pos} formed from ${base}. Topic: ${CKE_TOPICS[i % CKE_TOPICS.length]}.`,
    rule: `${rule}\nPułapka: forma z niewłaściwą końcówką albo bez wymaganej zmiany pisowni.`,
  })),
  ...TRANSFORMS.map(([unitId, keyword, answer, source, rule, also = [], mustMatch], i): Spec => ({
    id: `tr-${unitId.toLowerCase()}-${keyword.toLowerCase().replace(/[^a-z]/g, "")}`, unitId, format: "transform", keyword, answer, alsoAccepted: also,
    sourceMustMatch: mustMatch,
    brief: `sourceSentence: ${source}. stem: the same meaning rewritten with the gap for "${answer}". Topic: ${CKE_TOPICS[(i + 5) % CKE_TOPICS.length]}.`,
    rule,
  })),
];
