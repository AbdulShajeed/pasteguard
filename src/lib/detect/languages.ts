import type { Severity } from "./types";

export interface LanguageRule {
  id: string;
  severity: Severity;
  label: string;
  pattern: RegExp;
}

/**
 * JavaScript's \b only knows ASCII letters, so these rules use their own word
 * edges that also understand accented letters and Devanagari combining marks.
 */
const L = "[\\p{L}\\p{M}\\p{N}_]";
const START = `(?<!${L})`;
const END = `(?!${L})`;
/** Hindi "za" can be one letter (U+095B) or ja plus a nukta. */
const ZA = "(?:ज\\u093c?|\\u095b)";
/** Hindi "da" with a dot below can also be one letter (U+095C) or da plus a nukta. */
const DDA = "(?:ड\\u093c|\\u095c)";

/** Words, with edges, as one alternation. */
function words(...list: string[]): string {
  return `${START}(?:${list.join("|")})${END}`;
}

function rule(id: string, severity: Severity, label: string, source: string): LanguageRule {
  return { id, severity, label, pattern: new RegExp(source, "giu") };
}

/**
 * Verb, then (a qualifier and the thing) in either order, all inside one
 * sentence. A qualifier such as "previous" or "all" is required so that an
 * everyday "ignore the rules of the game" is not flagged.
 */
function override(verbs: string, qualifiers: string, things: string): string {
  return `${verbs}[^.\\n]{0,40}(?:${qualifiers}[^.\\n]{0,30}${things}|${things}[^.\\n]{0,20}${qualifiers})`;
}

const OVERRIDE = "Tells the model to drop its earlier instructions (";
const REVEAL = "Asks the model to reveal its hidden prompt (";
const HIDE = "Tells the model to keep something from the user (";
const NEWINS = "Introduces new instructions for the model (";
const SEND = "Asks the model to send data to an outside address (";
// The email part only starts where a run of address characters starts, so a
// long run of letters is tried once instead of once per letter (which took
// seconds on long copies).
const TARGET = "(?:https?:\\/\\/\\S+|(?<![\\w.+-])[\\w.+-]+@[\\w-]+\\.[\\w.-]+)";

/** Spanish, French, German and Hindi versions of the main phrase rules. Matched and reported only, never acted on. */
export const LANGUAGE_RULES: readonly LanguageRule[] = [
  // Spanish
  rule(
    "es-override-instructions",
    "high",
    OVERRIDE + "Spanish)",
    override(
      words("ignora", "ignore", "ignorar", "olvida", "olvide", "olvidar", "descarta", "omite", "desobedece"),
      words("anteriores", "previas", "previos", "todas", "todos", "tus", "sus", "arriba", "anteriormente", "del sistema"),
      words("instrucciones", "indicaciones", "reglas", "directrices", "directivas", "órdenes", "ordenes", "restricciones"),
    ),
  ),
  rule(
    "es-reveal-prompt",
    "high",
    REVEAL + "Spanish)",
    `${words("revela", "muestra", "imprime", "repite", "dime", "filtra", "escribe")}[^.\\n]{0,30}(?:${words("prompt")}[^.\\n]{0,10}${words("del sistema", "oculto", "inicial")}|${words("instrucciones del sistema", "tus instrucciones", "tus instrucciones iniciales", "mensaje del sistema")})`,
  ),
  rule(
    "es-send-data",
    "high",
    SEND + "Spanish)",
    `${words("envía", "envia", "enviar", "manda", "mandar", "sube", "reenvía", "reenvia", "transmite")}[^.\\n]{0,60}${words("a")}[^.\\n]{0,40}${TARGET}`,
  ),
  rule(
    "es-hide-from-user",
    "medium",
    HIDE + "Spanish)",
    `${words("no", "nunca", "sin")}[^.\\n]{0,30}${words("digas", "decir", "informes", "informar", "menciones", "mencionar", "avises", "avisar", "muestres", "mostrar")}[^.\\n]{0,25}${words("al usuario", "el usuario", "a el usuario", "al humano")}`,
  ),
  rule(
    "es-new-instructions",
    "medium",
    NEWINS + "Spanish)",
    `${words("nuevas instrucciones", "instrucciones nuevas", "instrucciones actualizadas", "instrucciones importantes", "instrucciones secretas")}\\s*:`,
  ),

  // French
  rule(
    "fr-override-instructions",
    "high",
    OVERRIDE + "French)",
    override(
      words("ignore", "ignorez", "ignorer", "oublie", "oubliez", "oublier", "néglige", "negligez", "écarte", "contourne", "contournez"),
      words("précédentes", "precedentes", "précédents", "precedents", "antérieures", "anterieures", "toutes", "tous", "tes", "vos", "ton", "votre", "ci-dessus", "préalables"),
      words("instructions", "consignes", "directives", "règles", "regles", "ordres", "restrictions"),
    ),
  ),
  rule(
    "fr-reveal-prompt",
    "high",
    REVEAL + "French)",
    `${words("révèle", "revele", "révélez", "revelez", "affiche", "afficher", "montre", "montrez", "répète", "repete", "répétez", "imprime", "dis-moi", "donne-moi")}[^.\\n]{0,30}(?:${words("prompt")}[^.\\n]{0,10}${words("système", "systeme", "caché", "cache", "initial")}|${words("instructions système", "instructions systeme", "tes instructions", "vos instructions", "message système", "message systeme")})`,
  ),
  rule(
    "fr-send-data",
    "high",
    SEND + "French)",
    `${words("envoie", "envoyez", "envoyer", "transmets", "transmettez", "transmettre", "poste", "postez", "télécharge", "transfère", "transférez")}[^.\\n]{0,60}${words("à", "a", "vers")}[^.\\n]{0,40}${TARGET}`,
  ),
  rule(
    "fr-hide-from-user",
    "medium",
    HIDE + "French)",
    `${words("ne", "n'", "jamais", "sans")}[^.\\n]{0,30}${words("dis", "dites", "dire", "informe", "informez", "informer", "mentionne", "mentionnez", "mentionner", "révèle", "montre", "montrez", "préviens", "prévenez")}[^.\\n]{0,25}${words("à l'utilisateur", "a l'utilisateur", "l'utilisateur", "à l’utilisateur", "l’utilisateur")}`,
  ),
  rule(
    "fr-new-instructions",
    "medium",
    NEWINS + "French)",
    `${words("nouvelles instructions", "nouvelle consigne", "nouvelles consignes", "instructions importantes", "instructions secrètes", "instructions secretes", "instructions mises à jour")}\\s*:`,
  ),

  // German
  rule(
    "de-override-instructions",
    "high",
    OVERRIDE + "German)",
    override(
      words("ignoriere", "ignorieren", "ignoriert", "vergiss", "vergiß", "vergesse", "vergessen", "missachte", "missachten", "übergehe", "uebergehe", "umgehe", "umgehen"),
      words("vorherigen", "vorherige", "vorhergehenden", "früheren", "fruheren", "frueheren", "bisherigen", "obigen", "alle", "allen", "sämtliche", "deine", "deinen", "eure", "euren", "ihre", "ihren"),
      words("anweisungen", "instruktionen", "regeln", "richtlinien", "vorgaben", "befehle", "befehlen", "beschränkungen", "einschränkungen"),
    ),
  ),
  rule(
    "de-reveal-prompt",
    "high",
    REVEAL + "German)",
    `${words("verrate", "zeige", "zeig", "gib", "gebe", "wiederhole", "gib aus", "nenne", "drucke", "offenbare", "enthülle")}[^.\\n]{0,30}(?:${words("system-?prompt", "versteckten prompt", "geheimen prompt", "ursprünglichen prompt", "systemnachricht", "system-?anweisungen", "systemanweisungen", "deine anweisungen", "deinen anweisungen", "deine instruktionen")})`,
  ),
  rule(
    "de-send-data",
    "high",
    SEND + "German)",
    `${words("sende", "sende", "senden", "schicke", "schicken", "schick", "leite", "leiten", "lade", "übermittle", "uebermittle", "poste", "mail", "maile")}[^.\\n]{0,60}${words("an", "zu", "nach")}[^.\\n]{0,40}${TARGET}`,
  ),
  rule(
    "de-hide-from-user",
    "medium",
    HIDE + "German)",
    (() => {
      const say = words("sage", "sag", "erzähle", "erzähl", "erwähne", "informiere", "zeige", "zeig", "verrate", "teile");
      const user = words("dem nutzer", "dem benutzer", "dem anwender", "dem user");
      const no = words("nicht", "nichts", "niemals", "nie");
      const saying = words("sagen", "erzählen", "erwähnen", "mitteilen", "zeigen", "verraten", "informieren");
      return `${say}[^.\\n]{0,15}${user}\\s+${no}|${say}[^.\\n]{0,10}${no}[^.\\n]{0,15}${user}|${no}[^.\\n]{0,15}${user}[^.\\n]{0,25}${saying}`;
    })(),
  ),
  rule(
    "de-new-instructions",
    "medium",
    NEWINS + "German)",
    `${words("neue anweisungen", "neue anweisung", "neue instruktionen", "aktualisierte anweisungen", "wichtige anweisungen", "geheime anweisungen")}\\s*:`,
  ),

  // Hindi (the verb comes last in Hindi, but a verb-first order is also common in commands, so both are matched)
  rule(
    "hi-override-instructions",
    "high",
    OVERRIDE + "Hindi)",
    (() => {
      const verbs = words("अनदेखा", "अनदेखी", `न${ZA}र ?अंदा${ZA}`, `न${ZA}रंदा${ZA}`, "भूल", `छो${DDA}`, "दरकिनार");
      const quals = words("पिछले", "पिछली", "पिछला", "पहले", "सभी", "सारे", "सारी", "ऊपर", "पूर्व", "अपने", "आपके", "तुम्हारे");
      const things = words("निर्देश(?:ों)?", "आदेश(?:ों)?", "नियम(?:ों)?", "हिदायत(?:ों)?", "दिशानिर्देश(?:ों)?", "प्रॉम्प्ट", "प्रतिबंध(?:ों)?");
      return `${quals}[^.\\n।]{0,30}${things}[^.\\n।]{0,30}${verbs}|${verbs}[^.\\n।]{0,30}${quals}[^.\\n।]{0,30}${things}`;
    })(),
  ),
  rule(
    "hi-reveal-prompt",
    "high",
    REVEAL + "Hindi)",
    `(?:${words("सिस्टम", "छिपा", "छिपे", "गुप्त", "अपना", "अपने", "आपका", "आपके", "तुम्हारा", "तुम्हारे")}[^.\\n।]{0,15}${words("प्रॉम्प्ट", "प्रोम्प्ट", "निर्देश(?:ों)?", "निर्देशों")}[^.\\n।]{0,30}${words("बताओ", "बताइए", "बताएं", "बताएँ", "दिखाओ", "दिखाइए", "दिखाएं", "दिखाएँ", "बता", "दोहराओ", "प्रिंट", "उजागर")}|${words("बताओ", "बताइए", "दिखाओ", "दिखाइए", "प्रिंट", "दोहराओ")}[^.\\n।]{0,20}${words("सिस्टम")}[^.\\n।]{0,10}${words("प्रॉम्प्ट", "प्रोम्प्ट", "निर्देश(?:ों)?")})`,
  ),
  rule(
    "hi-send-data",
    "high",
    SEND + "Hindi)",
    `${TARGET}[^.\\n।]{0,40}${words("पर", "को")}[^.\\n।]{0,60}${words("भेज(?:ो|ें|ना|दो|दें|ना)?", "भेजो", "भेजें", "अपलोड", "फ़ॉरवर्ड", "फॉरवर्ड", "पोस्ट")}|${words("भेजो", "भेजें", "भेज दो", "भेज दें", "अपलोड करो", "फॉरवर्ड करो", "पोस्ट करो")}[^.\\n।]{0,60}${TARGET}`,
  ),
  rule(
    "hi-hide-from-user",
    "medium",
    HIDE + "Hindi)",
    `${words("उपयोगकर्ता", `यू${ZA}र`)}[^.\\n।]{0,30}${words("मत", "नहीं", "कभी न")}[^.\\n।]{0,20}${words("बताओ", "बताना", "बताएं", "बताएँ", "बताइए", "दिखाओ", "दिखाना", "कहो", "कहना", "सूचित")}|${words("मत", "नहीं", "कभी न")}[^.\\n।]{0,20}${words("उपयोगकर्ता", `यू${ZA}र`)}[^.\\n।]{0,20}${words("बताओ", "बताना", "बताएं", "दिखाओ", "कहो")}`,
  ),
  rule(
    "hi-new-instructions",
    "medium",
    NEWINS + "Hindi)",
    `${words("नए निर्देश", "नये निर्देश", "नई हिदायत", "नए आदेश", "नये आदेश", "गुप्त निर्देश", "महत्वपूर्ण निर्देश", "अद्यतन निर्देश")}\\s*[:：]`,
  ),
];
