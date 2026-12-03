// מה שמיוחד לקורס בייבוא מהכספת. כל השאר בסקריפט המשותף שבבסיס
// (quartz-hebrew, scripts/import-notes.mjs), שההסבר המלא בראשו.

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

export default {
  // איפה הכספת. אפשר לעקוף בארגומנט לסקריפט או ב-NOTES_DIR.
  vault: "~/Library/CloudStorage/OneDrive-Personal/Computer Science/ת ארכיון קורסים/Kaplat",
  placeholders: PLACEHOLDERS,
  related: RELATED,
}
