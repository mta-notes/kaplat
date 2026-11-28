// מייבא את הסיכומים מהכספות של Obsidian לתיקייה content/ של האתר.
//
//   node scripts/import-notes.mjs [תיקיית הכספות]
//
// ברירת המחדל היא NOTES_DIR, ואם הוא לא מוגדר, המיקום ב-OneDrive. הסקריפט מוחק
// ובונה מחדש את התיקיות של הנושאים ואת content/images, ולא נוגע ב-content/index.md.
// מריצים אותו שוב אחרי כל שינוי בסיכומים.
//
// מה הוא עושה לכל נושא:
//   - מדלג על מה שלפני הפרק הראשון: עמוד השער, תוכן העניינים והקרדיט;
//   - מפצל לעמוד לכל כותרת # (פרק), ובנוסף בכל כותרת שב-splits (פרק ארוך שמתחלק לשניים,
//     או פרק שהכותרת # שלו חסרה בסיכום);
//   - מתקן קישורים פנימיים ([[#כותרת]]) כך שיצביעו לעמוד הנכון;
//   - מוסיף בסוף כל עמוד "ראו גם", עם הקישורים שב-RELATED, בתוך הנושא ובין נושאים;
//   - מעתיק את התמונות שהעמודים מציגים ל-content/images.

import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { basename, dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const here = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const vault = resolve(
  process.argv[2] ??
    process.env.NOTES_DIR ??
    join(process.env.HOME, "Library/CloudStorage/OneDrive-Personal/Computer Science/ת ארכיון קורסים/Kaplat"),
)
const content = join(here, "content")

// הנושאים שבאתר, לפי הסדר. file: הסיכום בכספת. pages: כתובת, כותרת ותיאור לכל עמוד, לפי
// הסדר שבו הוא מופיע אחרי הפיצול. title שלא כתוב נלקח מכותרת הפרק בסיכום.
// splits: כותרות ## שפותחות עמוד חדש (לפי המספר שלהן, "2.7").
const TOPICS = [
  {
    dir: "01-git",
    title: "Git",
    // הסיכום עוד בכתיבה: עמוד אחד שאומר את זה.
    placeholder: {
      slug: "01-coming-soon",
      title: "Git",
      description: "הסיכום של Git עוד בכתיבה.",
      body: [
        "> [!note] בעבודה",
        "> הסיכום של Git עדיין בכתיבה, והוא יעלה לכאן כשיהיה מוכן.",
        "",
        "בינתיים, Git מופיע בנושאים אחרים: פס הייצור של [[05-devops/04-ci|CI]] מתחיל ברגע שקוד חדש נכנס לגיט, והפייפליין של [[05-devops/05-cd|CD]] מגיע עד הפרודקשן.",
      ],
    },
  },
  {
    dir: "02-client-server",
    title: "ארכיטקטורת לקוח־שרת",
    file: "Client Server Architecture BOOK/Client Server Architecture.md",
    pages: [
      { slug: "01-foundations", description: "שרת, לקוח ופרוסס, ואיך הם מדברים: IP, TCP, פורט, סוקט ו־URL." },
      { slug: "02-http", description: "מבנה הבקשה והתשובה, סוגי ה־Method וקודי הסטטוס." },
      { slug: "03-server-side", description: "מעטפת שרת, Endpoints, דוגמאות ב־Java וב־JavaScript, ומה קורה כשנזרק Exception." },
      { slug: "04-json", description: "הפורמט שבו עובר המידע בין הלקוח לשרת, וההמרות הלוך וחזור." },
      { slug: "05-client-side", description: "שליחת בקשות מ־Postman ומהקוד, סינכרוני ואסינכרוני." },
    ],
  },
  {
    dir: "03-testing",
    title: "טסטים",
    file: "Testing BOOK/תמלול הרצאה.md",
    splits: [{ at: "5.5", title: "Dependency Injection ו־Mockito" }],
    pages: [
      { slug: "01-why-testing", description: "למה בכלל לדבר על טסטים, ומה זה תהליך Software Testing." },
      { slug: "02-characteristics", description: "ידני מול אוטומטי, פונקציונלי מול לא פונקציונלי, קופסה שחורה מול לבנה." },
      { slug: "03-test-layers", description: "Unit, Integration ו־System/E2E, לפי השכבות של המוצר." },
      { slug: "04-methodologies", description: "Incremental, TDD ו־BDD." },
      { slug: "05-java-example", title: "דוגמה מלאה ב־Java", description: "טסט ראשון למחשבון, ענפים, באג שנתפס ותלות חיצונית." },
      { slug: "06-mockito", description: "Total Control, הזרקת תלויות ו־Mocking עם Mockito." },
      { slug: "07-summary", title: "סיכום", description: "המאפיינים, השכבות והמתודולוגיות, בעמוד אחד." },
    ],
  },
  {
    dir: "04-logs",
    title: "לוגים",
    file: "Log BOOK/לוגים.md",
    splits: [{ at: "2.7", title: "היררכיה של לוגרים והקשר" }],
    pages: [
      { slug: "01-introduction", title: "הקדמות וחפירות", description: "מה זה לוגים, מה מתעדים, ולמה הדפסה למסך לא מספיקה." },
      { slug: "02-architecture", title: "לוגר, רמות, אפנדרים ו־Layout", description: "הארכיטקטורה הבסיסית, רמות הלוג, הקונפיגורציה, האפנדרים וה־Layout." },
      { slug: "03-hierarchy-and-context", description: "ההיררכיה של הלוגרים, Additivity, ו־MDC/NDC להוספת הקשר." },
      { slug: "04-configuration-tricks", description: "לוגים של מערכת הלוגים, טעינה אוטומטית, קונפיגורציה בקוד ולוגים אסינכרוניים." },
      { slug: "05-practical-tips", description: "Placeholders במקום קונקטנציה, ודחיית חישוב יקר." },
      { slug: "06-microservices", description: "מונוליט מול מיקרוסרוויסים, וריכוז הלוגים עם ELK." },
      { slug: "07-summary", title: "סיכום", description: "כל חמשת הפרקים, בקצרה." },
    ],
  },
  {
    dir: "05-devops",
    title: "DevOps",
    file: "DevOps BOOK/DevOps.md",
    splits: [{ at: "1.6", title: "פקודות בסיסיות בלינוקס" }],
    pages: [
      { slug: "01-linux-and-devops", description: "מה זה DevOps, מערכת הפעלה, לינוקס והארכיטקטורה שלה, ו־BASH." },
      { slug: "02-linux-commands", description: "תיקיות, קבצים, הרשאות, sudo, תהליכים, רשת והרצת אפליקציות." },
      { slug: "03-containers", description: "ממונוליט למיקרוסרוויסים, מכונות וירטואליות, דוקר, אימג'ים ו־Volumes." },
      { slug: "04-ci", description: "פס הייצור: בילד וטסטים על כל קוד חדש, וג'נקינס." },
      { slug: "05-cd", description: "Delivery מול Deployment, סביבות, Jenkinsfile ואסטרטגיות דיפלוימנט." },
    ],
  },
  {
    dir: "06-ai",
    title: "בינה מלאכותית",
    file: "AI BOOK/תמלול הרצאה.md",
    // בסיכום חסרה הכותרת של פרק 2; הוא מתחיל ב-"## 2.1".
    splits: [{ at: "2.1", title: "השפה המשותפת: טוקנים, אג'נטים ו־MCP" }],
    pages: [
      { slug: "01-basics", description: "איזה שימושים יש היום ל־AI, מ־Web UI ועד אג'נטים." },
      { slug: "02-vocabulary", description: "טוקנים, חלון הקשר, אג'נטים וסאב־אג'נטים, MCP, סקילים ומודלים מקומיים." },
      { slug: "03-skills", description: "Superpowers, claude-mem, Front-end design ו־Code review." },
    ],
  },
]

// "ראו גם" בסוף כל עמוד. כל קישור: [עמוד, כותרת בעמוד (או null), טקסט, למה כדאי לקרוא].
// הסקריפט בודק שכל עמוד וכל כותרת קיימים.
const RELATED = {
  "02-client-server/01-foundations": [
    ["02-client-server/02-http", null, "פרוטוקול HTTP", "השפה שהלקוח והשרת מדברים מעל חיבור ה־TCP."],
    ["05-devops/02-linux-commands", "1.14 ניהול רשת (Network Management)", "ניהול רשת בלינוקס", "ping ו־curl מול שרת אמיתי, מהטרמינל."],
    ["05-devops/03-containers", "2.8 דמו - getting started", "פורטים בדוקר", "אותו רעיון של פורט, עם מיפוי מהמחשב אל הקונטיינר."],
  ],
  "02-client-server/02-http": [
    ["02-client-server/05-client-side", null, "ארכיטקטורת צד לקוח", "שולחים את הבקשות האלה מ־Postman ומהקוד."],
    ["02-client-server/03-server-side", null, "ארכיטקטורת צד שרת", "מי שמקבל את הבקשה, מפרסר אותה ומחזיר Response."],
    ["06-ai/02-vocabulary", "2.3 MCP: ה־API של ה־AI", "MCP", "\"ה־API של ה־AI\": ממשק מוסכם בין אג'נט לכלי, כמו API בין לקוח לשרת."],
  ],
  "02-client-server/03-server-side": [
    ["02-client-server/04-json", null, "פורמט JSON", "הפורמט שהמעטפת ממירה אליו ומתוכו."],
    ["04-logs/01-introduction", "1.2 מה מתעדים?", "מה מתעדים בלוגים", "קריסות ואקספשנים הם בדיוק מה שהשרת צריך לרשום."],
    ["05-devops/02-linux-commands", "1.15 הרצת אפליקציות", "הרצת אפליקציות בלינוקס", "מריצים שרת Node.js או Python ורואים אותו מאזין על פורט."],
    ["03-testing/03-test-layers", null, "שכבות של טסטים", "שכבת ה־API של השרת, ואיך בודקים כל שכבה."],
  ],
  "02-client-server/04-json": [
    ["02-client-server/03-server-side", null, "ארכיטקטורת צד שרת", "מעטפת השרת עושה את ההמרות האלה לבד."],
    ["04-logs/02-architecture", "2.6 ה־Layout של הלוג", "JSON Layout", "לוגים בפרודקשן נכתבים בדרך כלל כ־JSON."],
  ],
  "02-client-server/05-client-side": [
    ["02-client-server/02-http", null, "פרוטוקול HTTP", "מבנה הבקשה שהקוד בונה, וקודי הסטטוס שחוזרים."],
    ["03-testing/06-mockito", null, "Mockito", "איך בודקים קוד שתלוי בשירות חיצוני, בלי לקרוא לו באמת."],
  ],
  "03-testing/01-why-testing": [
    ["03-testing/03-test-layers", null, "שכבות של טסטים", "אילו טסטים כותבים, ולאיזה חלק במוצר."],
    ["05-devops/04-ci", "3.2 פס הייצור: מה קורה כשנכנס קוד חדש", "פס הייצור של CI", "הטסטים רצים אוטומטית על כל קוד חדש."],
  ],
  "03-testing/02-characteristics": [
    ["03-testing/03-test-layers", null, "שכבות של טסטים", "השכבות, עם המאפיינים האלה בכל אחת."],
    ["03-testing/04-methodologies", null, "מתודולוגיות עבודה", "מתי כותבים את הטסטים ביחס לקוד."],
  ],
  "03-testing/03-test-layers": [
    ["03-testing/05-java-example", null, "דוגמה מלאה ב־Java", "Unit Test אמיתי, צעד אחרי צעד."],
    ["02-client-server/03-server-side", null, "ארכיטקטורת צד שרת", "שכבת ה־API מקרוב: Endpoints ומעטפת שרת."],
    ["05-devops/05-cd", "4.3 הסביבות: Sandbox, Staging, Production", "הסביבות", "איפה רצים טסטי System ו־E2E לפני הפרודקשן."],
  ],
  "03-testing/04-methodologies": [
    ["03-testing/05-java-example", null, "דוגמה מלאה ב־Java", "טסט ראשון, ואחר כך מוסיפים ענפים."],
    ["06-ai/03-skills", "3.1 Superpowers", "Superpowers", "סקיל שגורם לאג'נט לחשוב קודם על הטסטים, ברוח TDD."],
  ],
  "03-testing/05-java-example": [
    ["03-testing/06-mockito", null, "Dependency Injection ו־Mockito", "הפתרון לתלות החיצונית שנכנסה לתמונה."],
    ["03-testing/03-test-layers", "3.1 בדיקת יחידה (Unit Test)", "בדיקת יחידה", "מה בודקים ב־Unit Test, ומה לא."],
  ],
  "03-testing/06-mockito": [
    ["03-testing/03-test-layers", "3.2 בדיקת אינטגרציה (Integration Test)", "בדיקת אינטגרציה", "כשרוצים דווקא לבדוק את התלויות יחד."],
    ["02-client-server/05-client-side", null, "ארכיטקטורת צד לקוח", "קריאות HTTP לשירות אחר: תלות חיצונית קלאסית."],
  ],
  "03-testing/07-summary": [
    ["03-testing/01-why-testing", null, "לבנות תוכנה שעובדת", "חזרה להתחלה."],
    ["05-devops/04-ci", null, "CI", "איפה כל הטסטים האלה רצים בפועל."],
  ],
  "04-logs/01-introduction": [
    ["04-logs/02-architecture", null, "לוגר, רמות, אפנדרים ו־Layout", "איך מערכת לוגים מסודרת עונה על השאיפות האלה."],
    ["02-client-server/03-server-side", "3.3.4 מה קורה כשיש Exception בשרת?", "Exception בשרת", "הקליינט מקבל 500, והשרת צריך לתעד מה קרה."],
  ],
  "04-logs/02-architecture": [
    ["04-logs/03-hierarchy-and-context", null, "היררכיה של לוגרים והקשר", "שליטה בהרבה לוגרים דרך הגדרה אחת."],
    ["02-client-server/04-json", null, "פורמט JSON", "הפורמט של JSON Layout."],
  ],
  "04-logs/03-hierarchy-and-context": [
    ["04-logs/02-architecture", "2.3 רמות הלוג", "רמות הלוג", "הרמה שההיררכיה מורישה."],
    ["04-logs/04-configuration-tricks", null, "טריקים בקובץ הקונפיגורציה", "עוד דברים שעושים בקונפיגורציה בלי לגעת בקוד."],
  ],
  "04-logs/04-configuration-tricks": [
    ["04-logs/05-practical-tips", null, "טיפים פרקטיים", "עוד שתי דרכים לשמור על הביצועים."],
    ["04-logs/02-architecture", "2.4 קונפיגורציה", "קונפיגורציה", "הבסיס של קובץ הקונפיגורציה."],
  ],
  "04-logs/05-practical-tips": [
    ["04-logs/04-configuration-tricks", "3.4  לוגים אסינכרוניים", "לוגים אסינכרוניים", "הדרך השלישית לא לחסום את האפליקציה בגלל לוגים."],
    ["04-logs/02-architecture", "2.3 רמות הלוג", "רמות הלוג", "למה לוג כבוי עדיין יכול לעלות בביצועים."],
  ],
  "04-logs/06-microservices": [
    ["05-devops/03-containers", "2.1 ממונוליט למייקרוסרוויסים", "ממונוליט למיקרוסרוויסים", "למה עברו למיקרוסרוויסים מלכתחילה."],
    ["05-devops/02-linux-commands", "1.8 מבנה התיקיות בלינוקס", "מבנה התיקיות בלינוקס", "/var, איפה שקבצי הלוג יושבים על השרת."],
  ],
  "04-logs/07-summary": [
    ["04-logs/01-introduction", null, "הקדמות וחפירות", "חזרה להתחלה."],
    ["04-logs/06-microservices", null, "לאסוף לוגים ממיקרוסרוויסים", "ELK, בפירוט."],
  ],
  "05-devops/01-linux-and-devops": [
    ["05-devops/02-linux-commands", null, "פקודות בסיסיות בלינוקס", "מהתיאוריה לטרמינל."],
    ["05-devops/04-ci", "3.1 מה זה CI ולמה אנחנו צריכים אותו?", "מה זה CI", "החלק של DevOps שכל מפתח פוגש כל יום."],
  ],
  "05-devops/02-linux-commands": [
    ["02-client-server/01-foundations", "1.1.3 מה זה פרוסס?", "מה זה פרוסס", "התהליכים שמנהלים כאן הם מי שמתקשרים ברשת."],
    ["02-client-server/01-foundations", "1.2.4 לדייק את הפרוסס (Port)", "פורט", "מה זה בעצם הפורט שהשרת מאזין עליו."],
    ["04-logs/06-microservices", null, "לאסוף לוגים ממיקרוסרוויסים", "מה עושים כשהלוגים מפוזרים על הרבה שרתים."],
  ],
  "05-devops/03-containers": [
    ["04-logs/06-microservices", null, "לוגים ממיקרוסרוויסים", "הצד השני של המעבר: איך מרכזים את הלוגים של כל השירותים."],
    ["02-client-server/01-foundations", "1.2.4 לדייק את הפרוסס (Port)", "פורט", "הרקע למיפוי הפורטים בדמו."],
    ["05-devops/04-ci", null, "CI", "גם הבילד של קונטיינר הוא שלב בפס הייצור."],
  ],
  "05-devops/04-ci": [
    ["03-testing/03-test-layers", null, "שכבות של טסטים", "הטסטים שפס הייצור מריץ."],
    ["03-testing/01-why-testing", null, "למה טסטים", "מה קורה כשאין אותם."],
    ["01-git/01-coming-soon", null, "Git", "הטריגר של פס הייצור: קוד חדש שנכנס לגיט (הסיכום עוד בכתיבה)."],
  ],
  "05-devops/05-cd": [
    ["05-devops/04-ci", null, "CI", "השלב שלפני: בילד וטסטים."],
    ["05-devops/03-containers", "2.4 דוקר", "דוקר", "מה בעצם נפרס לשרתים."],
    ["03-testing/03-test-layers", "3.3 בדיקת System Test ו־E2E", "System ו־E2E", "הטסטים שרצים על Staging לפני שעולים לפרודקשן."],
  ],
  "06-ai/01-basics": [
    ["06-ai/02-vocabulary", null, "השפה המשותפת", "המושגים שצריך לפני שמתחילים לעבוד עם אג'נט."],
  ],
  "06-ai/02-vocabulary": [
    ["06-ai/03-skills", null, "ארבעת הסקילים המומלצים", "סקילים בפועל."],
    ["02-client-server/02-http", null, "פרוטוקול HTTP", "מה זה API ופרוטוקול, מהצד של לקוח ושרת."],
  ],
  "06-ai/03-skills": [
    ["03-testing/04-methodologies", "4.2 גישת TDD", "TDD", "לחשוב על הטסטים לפני הקוד, כמו ש־Superpowers עושה."],
    ["03-testing/01-why-testing", null, "למה טסטים", "למה צריך חותמת סופית לפני שמגישים."],
    ["05-devops/04-ci", null, "CI", "בדיקה אוטומטית על כל קוד חדש, גם כשאג'נט כתב אותו."],
  ],
}

const problems = []
const images = new Map() // שם → נתיב בכספת

// ---------------------------------------------------------------- קריאה ופיצול

const isFence = (line) => line.match(/^\s*(`{3,}|~{3,})/)

function splitChapters(text, topic) {
  const splits = new Map((topic.splits ?? []).map((s) => [s.at, s.title]))
  const chapters = []
  let fence = null
  let current = null
  for (const line of text.split("\n")) {
    const marker = isFence(line)
    if (marker) {
      if (!fence) fence = marker[1]
      else if (line.trim().startsWith(fence)) fence = null
    }
    const chapter = !fence && line.match(/^# (?:(\d+)\.?\s+)?(.+?)\s*$/)
    const section = !fence && line.match(/^## (\d+\.\d+)\s/)
    if (chapter) {
      current = { number: chapter[1] ?? "", title: chapter[2], lines: [] }
      chapters.push(current)
    } else if (section && splits.has(section[1])) {
      current = { number: section[1].split(".")[0], title: splits.get(section[1]), lines: [line] }
      chapters.push(current)
    } else if (current) {
      current.lines.push(line)
    }
  }
  return chapters
}

const topics = TOPICS.map((topic) => {
  if (topic.placeholder) return { ...topic, chapters: [{ ...topic.placeholder, lines: topic.placeholder.body, number: "" }] }
  const path = join(vault, topic.file)
  const text = readFileSync(path, "utf8").replace(/\r\n/g, "\n")
  const chapters = splitChapters(text, topic)
  if (chapters.length !== topic.pages.length) {
    throw new Error(`${topic.file}: ${chapters.length} עמודים, אבל ${topic.pages.length} ב-pages. עדכנו את TOPICS.`)
  }
  chapters.forEach((chapter, i) => Object.assign(chapter, { ...topic.pages[i], title: topic.pages[i].title ?? chapter.title }))
  return { ...topic, source: dirname(path), chapters }
})

for (const topic of topics) for (const chapter of topic.chapters) chapter.slug = `${topic.dir}/${chapter.slug}`

// ---------------------------------------------------------------- עוגנים

// Obsidian משמיט מקישור לכותרת סימנים כמו ":" ו-"?", אז משווים בלעדיהם.
const normal = (s) => s.replace(/[:?!,"'׳״]/g, "").replace(/\s+/g, " ").trim()

const headingsBySlug = new Map() // slug → Set של כותרות בעמוד
for (const topic of topics) {
  topic.headings = new Map() // טקסט כותרת → { slug, text }
  for (const chapter of topic.chapters) {
    const own = new Set()
    if (chapter.number) topic.headings.set(normal(`${chapter.number} ${chapter.title}`), { slug: chapter.slug, chapter: true })
    let fence = null
    for (const line of chapter.lines) {
      const marker = isFence(line)
      if (marker) {
        if (!fence) fence = marker[1]
        else if (line.trim().startsWith(fence)) fence = null
      }
      const h = !fence && line.match(/^#{2,6}\s+(.+?)\s*$/)
      if (!h) continue
      own.add(h[1])
      topic.headings.set(normal(h[1]), { slug: chapter.slug, text: h[1] })
    }
    headingsBySlug.set(chapter.slug, own)
  }
}

// הכותרות # של הפרקים המקוריים (כמו "# 1. הקדמות וחפירות") שייכות גם לעמוד.
for (const topic of topics) {
  if (!topic.file) continue
  const text = readFileSync(join(vault, topic.file), "utf8")
  for (const m of text.matchAll(/^# (\d+)\.?\s+(.+?)\s*$/gm)) {
    const chapter = topic.chapters.find((c) => c.number === m[1])
    if (chapter) topic.headings.set(normal(`${m[1]} ${m[2]}`), { slug: chapter.slug, chapter: true })
  }
}

// ---------------------------------------------------------------- כתיבת העמודים

for (const topic of topics) rmSync(join(content, topic.dir), { recursive: true, force: true })
rmSync(join(content, "images"), { recursive: true, force: true })

const yamlString = (s) => JSON.stringify(s)
const allSlugs = new Set(topics.flatMap((t) => t.chapters.map((c) => c.slug)))

for (const topic of topics) {
  mkdirSync(join(content, topic.dir), { recursive: true })
  for (const chapter of topic.chapters) {
    let body = chapter.lines.join("\n")
    body = obsidianOnly(body)
    // בעמוד הזמני הקישורים כבר כתובים לפי העמודים באתר.
    if (!topic.placeholder) body = outsideCode(body, (text) => fixLinks(text, topic, chapter))
    body = collectImages(body, topic, chapter)
    body = body.replace(/\n{3,}/g, "\n\n").trim()
    if (!topic.placeholder) body += related(chapter.slug)

    const front = ["---", `title: ${yamlString(chapter.title)}`, `group: ${yamlString(topic.title)}`]
    if (chapter.description) front.push(`description: ${yamlString(chapter.description)}`)
    front.push("---", "")
    writeFileSync(join(content, `${chapter.slug}.md`), front.join("\n") + "\n" + body + "\n")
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
      if (!fence) fence = marker[1]
      else if (line.trim().startsWith(fence)) fence = null
      out.push(line)
      continue
    }
    if (fence) out.push(line)
    else out.push(line.split(/(`[^`]*`)/).map((part, i) => (i % 2 ? part : fn(part))).join(""))
  }
  return out.join("\n")
}

// [[#כותרת|טקסט]] מצביע לסיכום כולו. אחרי הפיצול, כל קישור מקבל את הכתובת של העמוד
// שבו הכותרת נמצאת.
function fixLinks(text, topic, chapter) {
  return text.replace(/(!?)\[\[([^\]|#]*)(#[^\]|]+)?(\|[^\]]*)?\]\]/g, (all, embed, target, anchor, alias = "") => {
    if (embed) return all
    if (target.trim() || !anchor) {
      problems.push(`${chapter.slug}: קישור לקובץ אחר, ${all}`)
      return alias ? alias.slice(1) : target
    }
    const heading = anchor.slice(1)
    const found = topic.headings.get(normal(heading))
    if (!found) {
      problems.push(`${chapter.slug}: לא נמצאה הכותרת, ${all}`)
      return alias ? alias.slice(1) : heading
    }
    if (found.chapter) return `[[${found.slug}${alias || `|${heading}`}]]`
    const page = found.slug === chapter.slug ? "" : found.slug
    return `[[${page}#${found.text}${alias || `|${heading}`}]]`
  })
}

function collectImages(body, topic, chapter) {
  return body.replace(/!\[\[([^\]|#]+)(\|[^\]]*)?\]\]/g, (all, file) => {
    const name = basename(file.trim())
    const path = join(topic.source, name)
    if (!existsSync(path)) problems.push(`${chapter.slug}: תמונה חסרה, ${name}`)
    else if (images.has(name) && images.get(name) !== path) problems.push(`שתי תמונות באותו שם: ${name}`)
    else images.set(name, path)
    return all
  })
}

function related(slug) {
  const links = RELATED[slug]
  if (!links) {
    problems.push(`${slug}: אין קישורים ב-RELATED`)
    return ""
  }
  const lines = links.map(([target, heading, text, why]) => {
    if (!allSlugs.has(target)) problems.push(`${slug}: ראו גם לעמוד שלא קיים, ${target}`)
    if (heading && !headingsBySlug.get(target)?.has(heading)) problems.push(`${slug}: ראו גם לכותרת שלא קיימת, ${target}#${heading}`)
    return `- [[${target}${heading ? `#${heading}` : ""}|${text}]]: ${why}`
  })
  return `\n\n## ראו גם\n\n${lines.join("\n")}`
}

mkdirSync(join(content, "images"), { recursive: true })
for (const [name, path] of images) copyFileSync(path, join(content, "images", name))

for (const slug of Object.keys(RELATED)) if (!allSlugs.has(slug)) problems.push(`RELATED: אין עמוד ${slug}`)

const pages = topics.reduce((sum, t) => sum + t.chapters.length, 0)
console.log(`יובאו ${topics.length} נושאים: ${pages} עמודים, ${images.size} תמונות.`)
if (problems.length) {
  console.log(`\n${problems.length} דברים לבדוק:`)
  for (const p of problems) console.log(`  - ${p}`)
  process.exitCode = 1
}
