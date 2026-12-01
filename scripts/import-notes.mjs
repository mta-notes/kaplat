// מייבא את הסיכומים מהכספות של Obsidian לתיקייה content/ של האתר.
//
//   node scripts/import-notes.mjs [תיקיית הכספות]
//
// ברירת המחדל היא NOTES_DIR, ואם הוא לא מוגדר, המיקום ב-OneDrive: התיקייה Kaplat, שבה כל נושא
// הוא כספת משלו ("Git BOOK", "Client Server Architecture BOOK" וכן הלאה). הסקריפט מוחק ובונה
// מחדש את כל התיקיות שב-content/ (העמודים ו-images), ולא נוגע ב-content/index.md. מריצים אותו
// שוב אחרי כל שינוי בסיכומים, ואת content/ לא עורכים ביד.
//
// מה בכספות: בכל כספת יש תיקיית נושא "ב - שם הנושא" (האות היא מקום הנושא בקורס, א = 1), ובה קובץ
// לכל חלק, "NN - שם החלק.md". NN הוא מספר החלק בכל הקורס, ברצף מ-01, והוא לא מתחיל מחדש בכל
// נושא: האתר מסדר את העמודים לפי שם העמוד, ולכן המספר הזה קובע את הסדר. כל חלק נפתח במאפיינים
//
//   ---
//   publish: true
//   url: client-server/21-http
//   description: "משפט אחד על העמוד, לכרטיס בעמוד הבית ולתוצאות החיפוש."
//   ---
//   # חלק 21: פרוטוקול HTTP
//
// publish: האם החלק באתר. url: הכתובת של העמוד, <הנושא באנגלית>/<NN>-<העמוד>, באותיות קטנות, כש-NN הוא
// מספר החלק. description לא חובה. כותרת החלק ("# חלק N: שם") הופכת ל-title, ושם הנושא ל-group.
// חלק שלא מפורסם נשאר בכספת ולא עולה לאתר, אבל הוא סופר במספור.
//
// מה הסקריפט עושה:
//   - מוציא לאתר רק חלקים עם publish: true, ובודק שהמספרים (תיקיות, חלקים, url) עקביים ובסדר;
//   - מתקן קישורים ([[#כותרת]], וגם [[ב - נושא/NN - חלק#כותרת]] לחלק אחר) כך שיצביעו לעמוד הנכון.
//     קישור לחלק שעוד לא באתר נשאר טקסט, ויהפוך לקישור כשהחלק יתפרסם;
//   - מוסיף בסוף כל עמוד "ראו גם", עם הקישורים שב-RELATED, בתוך הנושא ובין נושאים;
//   - נושא שאין בו אף חלק מפורסם מקבל עמוד זמני אם יש לו כזה ב-PLACEHOLDERS (כרגע Git);
//   - מוריד ממנו מה ש-Obsidian סולח עליו והאתר לא (רווח קשיח אחרי סוג תיבת ההבלטה, מעברי עמוד);
//   - מעתיק את התמונות שהעמודים מציגים ל-content/images (מחפש אותן בכספת של הנושא).
//
// בסוף הוא מדפיס "דברים לבדוק", ויוצא עם קוד 1 אם יש כאלה. כספת בלי אף נושא לא מוחקת כלום.
//
// להוסיף חלק: קובץ חדש בתיקיית הנושא, עם המספר הבא. כשנוסף או זז חלק, המספרים של כל מה
// שאחריו (בשמות הקבצים, בכותרות ובכתובות) משתנים, ולכן עדיף להוסיף בסוף. "ראו גם" לחלק חדש
// כותבים ב-RELATED, לפי הכתובת בלי המספר ("testing/mockito").

import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { basename, dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const here = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const root = resolve(
  process.argv[2] ??
    process.env.NOTES_DIR ??
    join(process.env.HOME, "Library/CloudStorage/OneDrive-Personal/Computer Science/ת ארכיון קורסים/Kaplat"),
)
const content = join(here, "content")

// עמוד זמני לנושא שעוד אין בו חלק מפורסם, לפי שם הנושא באנגלית (החלק הראשון ב-url). הקישורים בגוף
// נכתבים בלי מספר החלק, "נושא/עמוד" (כמו ב-RELATED), והסקריפט משלים את המספר.
const PLACEHOLDERS = {
  git: {
    page: "00-coming-soon",
    title: "Git",
    description: "את Git לא פרסמתי, אולי בעתיד.",
    body: [
      "> [!note] לא פורסם",
      "> את הנושא Git לא פרסמתי: הוא ארוך ויש לי שם בלאגן. אולי בעתיד.",
      "",
      "בינתיים, Git מופיע בנושאים אחרים: פס הייצור של [[devops/ci|CI]] מתחיל ברגע שקוד חדש נכנס לגיט, והפייפליין של [[devops/cd|CD]] מגיע עד הפרודקשן.",
    ],
  },
}

// "ראו גם" בסוף כל עמוד. המפתח הוא העמוד, ולכל קישור: [עמוד, כותרת בעמוד (או null), טקסט, למה כדאי לקרוא].
// העמודים כתובים לפי ה-url בלי מספר החלק ("testing/mockito" לחלק testing/30-mockito), כדי שהרשימה לא
// תשתנה כשחלקים נוספים או זזים. הסקריפט בודק שכל עמוד וכל כותרת קיימים.
const RELATED = {
  "client-server/foundations": [
    ["client-server/http", null, "פרוטוקול HTTP", "השפה שהלקוח והשרת מדברים מעל חיבור ה־TCP."],
    ["devops/linux-commands", "1.14 ניהול רשת (Network Management)", "ניהול רשת בלינוקס", "ping ו־curl מול שרת אמיתי, מהטרמינל."],
    ["devops/containers", "2.8 דמו - getting started", "פורטים בדוקר", "אותו רעיון של פורט, עם מיפוי מהמחשב אל הקונטיינר."],
  ],
  "client-server/http": [
    ["client-server/client-side", null, "ארכיטקטורת צד לקוח", "שולחים את הבקשות האלה מ־Postman ומהקוד."],
    ["client-server/server-side", null, "ארכיטקטורת צד שרת", "מי שמקבל את הבקשה, מפרסר אותה ומחזיר Response."],
    ["ai/vocabulary", "2.3 MCP: ה־API של ה־AI", "MCP", "\"ה־API של ה־AI\": ממשק מוסכם בין אג'נט לכלי, כמו API בין לקוח לשרת."],
  ],
  "client-server/server-side": [
    ["client-server/json", null, "פורמט JSON", "הפורמט שהמעטפת ממירה אליו ומתוכו."],
    ["logs/introduction", "1.2 מה מתעדים?", "מה מתעדים בלוגים", "קריסות ואקספשנים הם בדיוק מה שהשרת צריך לרשום."],
    ["devops/linux-commands", "1.15 הרצת אפליקציות", "הרצת אפליקציות בלינוקס", "מריצים שרת Node.js או Python ורואים אותו מאזין על פורט."],
    ["testing/test-layers", null, "שכבות של טסטים", "שכבת ה־API של השרת, ואיך בודקים כל שכבה."],
  ],
  "client-server/json": [
    ["client-server/server-side", null, "ארכיטקטורת צד שרת", "מעטפת השרת עושה את ההמרות האלה לבד."],
    ["logs/architecture", "2.6 ה־Layout של הלוג", "JSON Layout", "לוגים בפרודקשן נכתבים בדרך כלל כ־JSON."],
  ],
  "client-server/client-side": [
    ["client-server/http", null, "פרוטוקול HTTP", "מבנה הבקשה שהקוד בונה, וקודי הסטטוס שחוזרים."],
    ["testing/mockito", null, "Mockito", "איך בודקים קוד שתלוי בשירות חיצוני, בלי לקרוא לו באמת."],
  ],
  "testing/why-testing": [
    ["testing/test-layers", null, "שכבות של טסטים", "אילו טסטים כותבים, ולאיזה חלק במוצר."],
    ["devops/ci", "3.2 פס הייצור: מה קורה כשנכנס קוד חדש", "פס הייצור של CI", "הטסטים רצים אוטומטית על כל קוד חדש."],
  ],
  "testing/characteristics": [
    ["testing/test-layers", null, "שכבות של טסטים", "השכבות, עם המאפיינים האלה בכל אחת."],
    ["testing/methodologies", null, "מתודולוגיות עבודה", "מתי כותבים את הטסטים ביחס לקוד."],
  ],
  "testing/test-layers": [
    ["testing/java-example", null, "דוגמה מלאה ב־Java", "Unit Test אמיתי, צעד אחרי צעד."],
    ["client-server/server-side", null, "ארכיטקטורת צד שרת", "שכבת ה־API מקרוב: Endpoints ומעטפת שרת."],
    ["devops/cd", "4.3 הסביבות: Sandbox, Staging, Production", "הסביבות", "איפה רצים טסטי System ו־E2E לפני הפרודקשן."],
  ],
  "testing/methodologies": [
    ["testing/java-example", null, "דוגמה מלאה ב־Java", "טסט ראשון, ואחר כך מוסיפים ענפים."],
    ["ai/skills", "3.1 Superpowers", "Superpowers", "סקיל שגורם לאג'נט לחשוב קודם על הטסטים, ברוח TDD."],
  ],
  "testing/java-example": [
    ["testing/mockito", null, "Dependency Injection ו־Mockito", "הפתרון לתלות החיצונית שנכנסה לתמונה."],
    ["testing/test-layers", "3.1 בדיקת יחידה (Unit Test)", "בדיקת יחידה", "מה בודקים ב־Unit Test, ומה לא."],
  ],
  "testing/mockito": [
    ["testing/test-layers", "3.2 בדיקת אינטגרציה (Integration Test)", "בדיקת אינטגרציה", "כשרוצים דווקא לבדוק את התלויות יחד."],
    ["client-server/client-side", null, "ארכיטקטורת צד לקוח", "קריאות HTTP לשירות אחר: תלות חיצונית קלאסית."],
  ],
  "testing/summary": [
    ["testing/why-testing", null, "לבנות תוכנה שעובדת", "חזרה להתחלה."],
    ["devops/ci", null, "CI", "איפה כל הטסטים האלה רצים בפועל."],
  ],
  "logs/introduction": [
    ["logs/architecture", null, "לוגר, רמות, אפנדרים ו־Layout", "איך מערכת לוגים מסודרת עונה על השאיפות האלה."],
    ["client-server/server-side", "3.3.4 מה קורה כשיש Exception בשרת?", "Exception בשרת", "הקליינט מקבל 500, והשרת צריך לתעד מה קרה."],
  ],
  "logs/architecture": [
    ["logs/hierarchy-and-context", null, "היררכיה של לוגרים והקשר", "שליטה בהרבה לוגרים דרך הגדרה אחת."],
    ["client-server/json", null, "פורמט JSON", "הפורמט של JSON Layout."],
  ],
  "logs/hierarchy-and-context": [
    ["logs/architecture", "2.3 רמות הלוג", "רמות הלוג", "הרמה שההיררכיה מורישה."],
    ["logs/configuration-tricks", null, "טריקים בקובץ הקונפיגורציה", "עוד דברים שעושים בקונפיגורציה בלי לגעת בקוד."],
  ],
  "logs/configuration-tricks": [
    ["logs/practical-tips", null, "טיפים פרקטיים", "עוד שתי דרכים לשמור על הביצועים."],
    ["logs/architecture", "2.4 קונפיגורציה", "קונפיגורציה", "הבסיס של קובץ הקונפיגורציה."],
  ],
  "logs/practical-tips": [
    ["logs/configuration-tricks", "3.4  לוגים אסינכרוניים", "לוגים אסינכרוניים", "הדרך השלישית לא לחסום את האפליקציה בגלל לוגים."],
    ["logs/architecture", "2.3 רמות הלוג", "רמות הלוג", "למה לוג כבוי עדיין יכול לעלות בביצועים."],
  ],
  "logs/microservices": [
    ["devops/containers", "2.1 ממונוליט למייקרוסרוויסים", "ממונוליט למיקרוסרוויסים", "למה עברו למיקרוסרוויסים מלכתחילה."],
    ["devops/linux-commands", "1.8 מבנה התיקיות בלינוקס", "מבנה התיקיות בלינוקס", "/var, איפה שקבצי הלוג יושבים על השרת."],
  ],
  "logs/summary": [
    ["logs/introduction", null, "הקדמות וחפירות", "חזרה להתחלה."],
    ["logs/microservices", null, "לאסוף לוגים ממיקרוסרוויסים", "ELK, בפירוט."],
  ],
  "devops/linux-and-devops": [
    ["devops/linux-commands", null, "פקודות בסיסיות בלינוקס", "מהתיאוריה לטרמינל."],
    ["devops/ci", "3.1 מה זה CI ולמה אנחנו צריכים אותו?", "מה זה CI", "החלק של DevOps שכל מפתח פוגש כל יום."],
  ],
  "devops/linux-commands": [
    ["client-server/foundations", "1.1.3 מה זה פרוסס?", "מה זה פרוסס", "התהליכים שמנהלים כאן הם מי שמתקשרים ברשת."],
    ["client-server/foundations", "1.2.4 לדייק את הפרוסס (Port)", "פורט", "מה זה בעצם הפורט שהשרת מאזין עליו."],
    ["logs/microservices", null, "לאסוף לוגים ממיקרוסרוויסים", "מה עושים כשהלוגים מפוזרים על הרבה שרתים."],
  ],
  "devops/containers": [
    ["logs/microservices", null, "לוגים ממיקרוסרוויסים", "הצד השני של המעבר: איך מרכזים את הלוגים של כל השירותים."],
    ["client-server/foundations", "1.2.4 לדייק את הפרוסס (Port)", "פורט", "הרקע למיפוי הפורטים בדמו."],
    ["devops/ci", null, "CI", "גם הבילד של קונטיינר הוא שלב בפס הייצור."],
  ],
  "devops/ci": [
    ["testing/test-layers", null, "שכבות של טסטים", "הטסטים שפס הייצור מריץ."],
    ["testing/why-testing", null, "למה טסטים", "מה קורה כשאין אותם."],
    ["git/coming-soon", null, "Git", "הטריגר של פס הייצור: קוד חדש שנכנס לגיט (הסיכום עוד בכתיבה)."],
  ],
  "devops/cd": [
    ["devops/ci", null, "CI", "השלב שלפני: בילד וטסטים."],
    ["devops/containers", "2.4 דוקר", "דוקר", "מה בעצם נפרס לשרתים."],
    ["testing/test-layers", "3.3 בדיקת System Test ו־E2E", "System ו־E2E", "הטסטים שרצים על Staging לפני שעולים לפרודקשן."],
  ],
  "ai/basics": [
    ["ai/vocabulary", null, "השפה המשותפת", "המושגים שצריך לפני שמתחילים לעבוד עם אג'נט."],
  ],
  "ai/vocabulary": [
    ["ai/skills", null, "ארבעת הסקילים המומלצים", "סקילים בפועל."],
    ["client-server/http", null, "פרוטוקול HTTP", "מה זה API ופרוטוקול, מהצד של לקוח ושרת."],
  ],
  "ai/skills": [
    ["testing/methodologies", "4.2 גישת TDD", "TDD", "לחשוב על הטסטים לפני הקוד, כמו ש־Superpowers עושה."],
    ["testing/why-testing", null, "למה טסטים", "למה צריך חותמת סופית לפני שמגישים."],
    ["devops/ci", null, "CI", "בדיקה אוטומטית על כל קוד חדש, גם כשאג'נט כתב אותו."],
  ],
}

const problems = [] // מונעים פרסום: הסקריפט יוצא עם קוד 1
const warnings = [] // רק לידיעה
const pending = new Set() // חלקים שיש אליהם קישורים, אבל הם עוד לא באתר
const images = new Map() // שם → נתיב בכספת
const vaultFiles = new Map() // כספת → כל הקבצים בה, לחיפוש תמונות

// ---------------------------------------------------------------- הכספות

const isFence = (line) => line.match(/^((?:>\s?)*)\s*(`{3,}|~{3,})/)
const closesFence = (line, fence) => line.replace(/^(?:>\s?)*\s*/, "").startsWith(fence)
const URL_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*\/[a-z0-9]+(-[a-z0-9]+)*$/
// הנושאים הם תיקיות "א - שם", "ב - שם" וכן הלאה: האות היא מקום הנושא בקורס (א = 1).
const LETTERS = "אבגדהוזחטיכלמנסעפצקרשת"
const pad = (n) => String(n).padStart(2, "0")

// תיקיות הנושא יושבות בכל כספת (תיקייה אחת מתחת ל-root), ואם מישהו שם נושא ישר ב-root, גם שם.
const vaults = [
  root,
  ...readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => join(root, entry.name)),
]
const found = []
for (const vault of vaults) {
  for (const entry of readdirSync(vault, { withFileTypes: true })) {
    const m = entry.isDirectory() && entry.name.match(/^([א-ת]) - (.+)$/)
    if (!m) continue
    const n = LETTERS.indexOf(m[1]) + 1
    if (!n) problems.push(`${entry.name}: האות ${m[1]} לא יכולה לפתוח נושא (רק ${LETTERS})`)
    else found.push({ vault, folder: entry.name, n, title: m[2].trim() })
  }
}
found.sort((a, b) => a.n - b.n)
for (let i = 1; i < found.length; i++) {
  if (found[i].n === found[i - 1].n) problems.push(`שתי תיקיות נושא עם אותה אות: "${found[i - 1].folder}" ו-"${found[i].folder}"`)
}

// כל הנושאים וכל החלקים שבכספות, לפי הסדר בקורס, גם אלה שלא מתפרסמים: קישור לחלק שלא
// מתפרסם צריך לדעת שהחלק קיים.
const book = found.map((topic) => {
  const names = readdirSync(join(topic.vault, topic.folder))
  for (const name of names) {
    if (name.endsWith(".md") && !/^\d+ - .+\.md$/.test(name)) warnings.push(`${topic.folder}/${name}: שם קובץ שהסקריפט מדלג עליו (צריך "NN - שם.md")`)
  }
  return {
    ...topic,
    parts: names
      .map((name) => name.match(/^(\d+) - (.+)\.md$/))
      .filter(Boolean)
      .sort((a, b) => Number(a[1]) - Number(b[1]))
      .map((m) => readPart(topic, m)),
  }
})

// "key: value" בכל שורה, בין שתי שורות "---". ערך במירכאות כפולות נקרא כמו ב-YAML/JSON.
function readProps(lines, where) {
  const props = {}
  if (lines[0].trim() !== "---") return { props, lines }
  const end = lines.findIndex((line, i) => i > 0 && line.trim() === "---")
  if (end === -1) {
    problems.push(`${where}: בלוק המאפיינים (---) לא נסגר`)
    return { props, lines }
  }
  for (const line of lines.slice(1, end)) {
    const p = line.match(/^([\w-]+):\s*(.*?)\s*$/)
    if (!p) continue
    let value = p[2]
    if (/^".*"$/.test(value)) {
      try {
        value = JSON.parse(value)
      } catch {
        problems.push(`${where}: הערך של ${p[1]} לא תקין, ${value}`)
      }
    } else value = value.replace(/^'(.*)'$/, "$1")
    props[p[1]] = value
  }
  return { props, lines: lines.slice(end + 1) }
}

function readPart(topic, m) {
  const file = m[0]
  const where = `${topic.folder}/${file}`
  const raw = readFileSync(join(topic.vault, topic.folder, file), "utf8").replace(/\r\n/g, "\n").split("\n")
  const { props, lines: rest } = readProps(raw, where)
  let lines = rest
  if (props.publish !== undefined && props.publish !== "true" && props.publish !== "false") {
    problems.push(`${where}: publish צריך להיות true או false, ולא "${props.publish}"`)
  }
  const publish = props.publish === "true"
  const part = Number(m[1])
  if (publish && !URL_PATTERN.test(props.url ?? "")) {
    problems.push(`${where}: publish: true, אבל url ${props.url ? `"${props.url}" לא תקין` : "חסר"} (צריך <נושא>/<NN>-<עמוד>, באנגלית ובאותיות קטנות)`)
  } else if (props.url && URL_PATTERN.test(props.url) && !props.url.split("/")[1].startsWith(`${pad(part)}-`)) {
    problems.push(`${where}: העמוד ב-url ("${props.url}") צריך לפתוח במספר החלק, ${pad(part)}-`)
  }

  const first = lines.findIndex((line) => line.trim() !== "")
  const heading = lines[first]?.match(/^# חלק (\d+):\s*(.+?)\s*$/)
  let title = m[2]
  if (heading) {
    if (Number(heading[1]) !== part) problems.push(`${where}: הכותרת היא "חלק ${heading[1]}", אבל מספר הקובץ ${part}`)
    title = heading[2]
    lines = lines.slice(first + 1)
  } else {
    problems.push(`${where}: השורה הראשונה אחרי המאפיינים היא לא "# חלק ${part}: ..."`)
  }
  return {
    part,
    file: file.replace(/\.md$/, ""),
    heading: heading?.[0].slice(2),
    title,
    description: props.description || undefined,
    published: publish && URL_PATTERN.test(props.url ?? ""),
    slug: props.url,
    lines,
  }
}

// המספרים בכל הקורס: חלק אחרי חלק, בלי כפילויות ובלי לחזור אחורה.
{
  const parts = book.flatMap((topic) => topic.parts)
  if (parts.length && parts[0].part !== 1) warnings.push(`החלק הראשון הוא ${parts[0].part}, ולא 1`)
  for (let i = 1; i < parts.length; i++) {
    const [before, after] = [parts[i - 1], parts[i]]
    if (after.part === before.part) problems.push(`שני חלקים עם המספר ${after.part}: "${before.file}" ו-"${after.file}"`)
    else if (after.part < before.part) problems.push(`חלק ${after.part} ("${after.file}") בא אחרי חלק ${before.part}: המספרים צריכים לעלות לאורך כל הקורס`)
    else if (after.part !== before.part + 1) warnings.push(`חסרים חלקים בין ${before.part} ל-${after.part}`)
  }
}

// שם הנושא באנגלית (החלק הראשון ב-url) אחיד בכל החלקים של נושא.
for (const topic of book) {
  const slugs = new Set(topic.parts.filter((p) => p.slug && URL_PATTERN.test(p.slug)).map((p) => p.slug.split("/")[0]))
  if (slugs.size > 1) problems.push(`${topic.folder}: כמה שמות נושא ב-url, ${[...slugs].join(", ")}`)
  topic.slug = [...slugs][0]
}

// מה שמתפרסם: החלקים עם publish: true. אלה אותם אובייקטים כמו ב-book, כך ש-fixLinks יכול
// להשוות ביניהם. נושא בלי חלק מפורסם מקבל את העמוד הזמני שלו, אם יש.
const topics = book
  .map((topic) => {
    const pages = topic.parts.filter((part) => part.published)
    const placeholder = PLACEHOLDERS[topic.slug]
    if (!pages.length && placeholder) {
      pages.push({
        placeholder: true,
        slug: `${topic.slug}/${placeholder.page}`,
        title: placeholder.title,
        description: placeholder.description,
        lines: placeholder.body,
      })
    }
    return { ...topic, pages }
  })
  .filter((topic) => topic.pages.length)

const keyOf = (slug) => slug.replace(/\/\d+-/, "/") // "testing/30-mockito" → "testing/mockito"
const pageByKey = new Map()
for (const topic of topics) {
  for (const page of topic.pages) {
    if (pageByKey.has(keyOf(page.slug))) problems.push(`שני עמודים עם אותה כתובת בלי המספר, ${keyOf(page.slug)}`)
    pageByKey.set(keyOf(page.slug), page)
  }
}
for (const key of Object.keys(PLACEHOLDERS)) if (!book.some((topic) => topic.slug === key)) warnings.push(`PLACEHOLDERS: אין תיקיית נושא ${key}`)

// האתר מסדר את העמודים לפי שם העמוד, החלק שאחרי ה-/ ב-url (כמו localeCompare עם numeric,
// ב-theme/components/chapters.ts), וממספר אותם 01, 02, 03... לפי הסדר.
{
  const pages = topics.flatMap((topic) => topic.pages)
  const name = (slug) => slug.split("/").pop()
  const order = (a, b) => name(a).localeCompare(name(b), "en", { numeric: true, sensitivity: "base" })
  for (let i = 1; i < pages.length; i++) {
    const [before, after] = [pages[i - 1], pages[i]]
    if (order(before.slug, after.slug) === 0) problems.push(`שני עמודים עם אותו שם, ${before.slug} ו-${after.slug}`)
    else if (order(before.slug, after.slug) > 0) problems.push(`האתר יציג את ${after.slug} לפני ${before.slug}: המספר ב-url צריך לבוא אחרי זה של החלק שלפניו`)
  }
  // המספר שהאתר מציג הוא המקום של העמוד ברשימה, וזה לא מספר החלק כשיש חלקים שלא מפורסמים לפניו.
  const groups = []
  pages.forEach((page, i) => {
    if (page.placeholder) return
    const shift = page.part - (i + 1)
    if (!shift) return
    const last = groups.at(-1)
    if (last && last.shift === shift && last.index === i - 1) Object.assign(last, { to: page.part, toPage: i + 1, index: i })
    else groups.push({ shift, from: page.part, to: page.part, fromPage: i + 1, toPage: i + 1, index: i })
  })
  for (const g of groups) {
    const range = (a, b, fmt) => (a === b ? fmt(a) : `${fmt(a)}–${fmt(b)}`)
    warnings.push(`${g.from === g.to ? "חלק" : "חלקים"} ${range(g.from, g.to, String)} יוצגו באתר כעמוד${g.from === g.to ? "" : "ים"} ${range(g.fromPage, g.toPage, pad)}, כי חלקים שלפניהם לא מפורסמים`)
  }
}

// ---------------------------------------------------------------- עוגנים

// Obsidian משמיט מקישור לכותרת סימנים כמו ":" ו-"?", אז משווים בלעדיהם.
const normal = (s) => s.replace(/[:?!,"'׳״]/g, "").replace(/\s+/g, " ").trim()

for (const topic of topics) {
  for (const page of topic.pages) {
    page.headings = new Map() // טקסט כותרת (בלי סימנים) → הכותרת כמו שהיא
    page.own = new Set() // הכותרות כמו שהן, ל-RELATED
    let fence = null
    for (const line of page.lines) {
      const marker = isFence(line)
      if (marker) {
        if (!fence) fence = marker[2]
        else if (closesFence(line, fence)) fence = null
        continue
      }
      const h = !fence && line.match(/^#{2,6}\s+(.+?)\s*$/)
      if (!h) continue
      page.headings.set(normal(h[1]), h[1])
      page.own.add(h[1])
    }
  }
}

// ---------------------------------------------------------------- כתיבת העמודים

// כל תיקייה ב-content/ נוצרת כאן (עמודים ו-images), כך שחלק שהפסיק להתפרסם נמחק מהאתר.
// כספת שלא מניבה אף נושא לא מוחקת כלום.
if (!topics.length) {
  console.log("לא נמצא אף נושא מפורסם בכספות, ולכן content/ לא השתנה.")
  for (const p of problems) console.log(`  - ${p}`)
  process.exit(1)
}
for (const entry of readdirSync(content, { withFileTypes: true })) {
  if (entry.isDirectory()) rmSync(join(content, entry.name), { recursive: true, force: true })
}

const yamlString = (s) => JSON.stringify(s)

for (const topic of topics) {
  for (const page of topic.pages) {
    mkdirSync(dirname(join(content, `${page.slug}.md`)), { recursive: true })
    let body = page.lines.join("\n")
    body = obsidianOnly(body)
    // בעמוד הזמני הקישורים כתובים לפי "נושא/עמוד", בלי המספר.
    body = page.placeholder
      ? resolveKeys(body, page)
      : outsideCode(body, (text) => fixLinks(text, topic, page))
    body = collectImages(body, topic, page)
    body = body.replace(/\n{3,}/g, "\n\n").trim()
    if (!page.placeholder) body += related(page)

    const front = ["---", `title: ${yamlString(page.title)}`, `group: ${yamlString(topic.title)}`, `topic: ${topic.n}`]
    if (page.description) front.push(`description: ${yamlString(page.description)}`)
    front.push("---", "")
    writeFileSync(join(content, `${page.slug}.md`), front.join("\n") + "\n" + body + "\n")
  }
}

// דברים ש-Obsidian סולח עליהם והאתר לא:
//   - רווח קשיח (nbsp) אחרי סוג תיבת ההבלטה: Quartz לא מזהה את התיבה;
//   - <div class="page-break">, שנועד רק לייצוא ל-PDF.
function obsidianOnly(body) {
  return body
    .replace(/^((?:>\s*)+\[![^\]]+\][+-]?)[ \t ]+$/gm, "$1")
    .replace(/^((?:>\s*)+\[![^\]]+\][+-]?) +/gm, "$1 ")
    .replace(/^<div class="page-break"><\/div>\s*$/gm, "")
}

// מפעיל fn רק על הטקסט שמחוץ לבלוקי קוד ולקוד בתוך שורה, כדי ש-[[...]] בקוד יישאר כמו שהוא.
function outsideCode(body, fn) {
  const out = []
  let fence = null
  for (const line of body.split("\n")) {
    const marker = isFence(line)
    if (marker) {
      if (!fence) fence = marker[2]
      else if (closesFence(line, fence)) fence = null
      out.push(line)
      continue
    }
    if (fence) out.push(line)
    else out.push(line.split(/(`[^`]*`)/).map((part, i) => (i % 2 ? part : fn(part))).join(""))
  }
  return out.join("\n")
}

// [[#כותרת|טקסט]] מצביע לכותרת באותו חלק, ו-[[ג - טסטים/30 - שם החלק#כותרת|טקסט]] (או בלי התיקייה,
// לחלק באותו נושא) לחלק אחר. כל קישור מקבל את הכתובת של העמוד באתר ואת הכותרת כמו שהיא כתובה בו.
function fixLinks(text, topic, page) {
  return text.replace(/(!?)\[\[([^\]|#]*)(#[^\]|]+)?((?:\\?\|)[^\]]*)?\]\]/g, (all, embed, target, anchor, alias) => {
    if (embed) return all
    // בתוך טבלה כותבים [[...\|...]]: ה-\ נשאר צמוד לטקסט שלפני ה-|.
    const bar = alias?.startsWith("\\|") ? "\\|" : "|"
    const shown = alias ? alias.slice(bar.length) : undefined
    target = target.trim().replace(/\\$/, "")
    anchor = anchor?.slice(1).replace(/\\$/, "").trim()

    let linked = page
    if (target) {
      const [folder, file] = target.includes("/") ? target.split("/") : [topic.folder, target]
      linked = book.find((t) => t.folder === folder.trim())?.parts.find((c) => c.file === file.trim())
      if (!linked) {
        problems.push(`${page.slug}: קישור לחלק שלא קיים בכספת, ${all}`)
        return shown ?? anchor ?? file
      }
      if (!linked.published) {
        pending.add(`${folder.trim()}/${linked.file}`)
        return shown ?? anchor ?? file
      }
    }
    if (!anchor || (linked.heading && normal(anchor) === normal(linked.heading))) {
      if (linked === page && !target) problems.push(`${page.slug}: קישור ריק, ${all}`)
      return `[[${linked.slug}${bar}${shown ?? linked.title}]]`
    }
    const heading = linked.headings.get(normal(anchor))
    if (!heading) {
      // קישור שבור גם ב-Obsidian: נשאר רק הטקסט.
      problems.push(`${page.slug}: לא נמצאה הכותרת, ${all}`)
      return shown ?? anchor
    }
    const where = linked === page ? "" : linked.slug
    return `[[${where}#${heading}${bar}${shown ?? anchor}]]`
  })
}

// קישורים כתובים "נושא/עמוד", בלי מספר החלק: [[devops/ci|CI]] → [[devops/42-ci|CI]].
function resolveKeys(text, page) {
  return text.replace(/\[\[([a-z0-9-]+\/[a-z0-9-]+)(\|[^\]]*)?\]\]/g, (all, key, alias = "") => {
    const target = pageByKey.get(key)
    if (!target) {
      problems.push(`${page.slug}: קישור לעמוד שלא באתר, ${all}`)
      return alias ? alias.slice(1) : key
    }
    return `[[${target.slug}${alias || `|${target.title}`}]]`
  })
}

// תמונות: ![[שם]]. מחפשים את הקובץ בכספת של הנושא (בכל תיקיותיה) לפי השם שלו.
function findInVault(vault, name) {
  if (!vaultFiles.has(vault)) {
    vaultFiles.set(
      vault,
      readdirSync(vault, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && !/(^|\/)\.[^/]+(\/|$)/.test(entry.parentPath.slice(vault.length)))
        .map((entry) => join(entry.parentPath, entry.name)),
    )
  }
  return vaultFiles.get(vault).filter((path) => basename(path) === name)
}

function collectImages(body, topic, page) {
  return body.replace(/!\[\[([^\]|#]+)(\|[^\]]*)?\]\]/g, (all, file) => {
    const name = basename(file.trim())
    const found = findInVault(topic.vault, name)
    if (found.length === 0) problems.push(`${page.slug}: תמונה חסרה, ${name}`)
    else if (found.length > 1) problems.push(`${page.slug}: כמה קבצים בשם ${name} בכספת`)
    else if (images.has(name) && images.get(name) !== found[0]) problems.push(`שתי תמונות באותו שם: ${name}`)
    else images.set(name, found[0])
    return all
  })
}

function related(page) {
  const key = keyOf(page.slug)
  const links = RELATED[key]
  if (!links) {
    problems.push(`${page.slug}: אין קישורים ב-RELATED`)
    return ""
  }
  const lines = links.map(([targetKey, heading, text, why]) => {
    const target = pageByKey.get(targetKey)
    if (!target) {
      problems.push(`${page.slug}: ראו גם לעמוד שלא קיים, ${targetKey}`)
      return `- ${text}: ${why}`
    }
    if (heading && !target.own?.has(heading)) problems.push(`${page.slug}: ראו גם לכותרת שלא קיימת, ${targetKey}#${heading}`)
    return `- [[${target.slug}${heading ? `#${heading}` : ""}|${text}]]: ${why}`
  })
  return `\n\n## ראו גם\n\n${lines.join("\n")}`
}

mkdirSync(join(content, "images"), { recursive: true })
for (const [name, path] of images) copyFileSync(path, join(content, "images", name))

for (const key of Object.keys(RELATED)) if (!pageByKey.has(key)) problems.push(`RELATED: אין עמוד ${key}`)

const pages = topics.reduce((sum, t) => sum + t.pages.length, 0)
console.log(`יובאו ${topics.length} נושאים: ${pages} עמודים, ${images.size} תמונות.`)
if (pending.size) {
  console.log(`\nקישורים לחלקים שעוד לא באתר נשארו טקסט (יהפכו לקישורים כשהחלקים יתפרסמו):`)
  for (const name of [...pending].sort((a, b) => a.localeCompare(b, "he", { numeric: true }))) console.log(`  - ${name}`)
}
if (warnings.length) {
  console.log(`\nלידיעה:`)
  for (const w of warnings) console.log(`  - ${w}`)
}
if (problems.length) {
  console.log(`\n${problems.length} דברים לבדוק:`)
  for (const p of problems) console.log(`  - ${p}`)
  process.exitCode = 1
}
