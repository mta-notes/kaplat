// הגדרות הקורס: הקובץ היחיד שחובה לערוך בקורס חדש. כל השאר (עיצוב, רכיבים,
// פריסה) מגיע מריפו הבסיס, mta-notes/quartz-hebrew, שנמשך ל-.theme/ בכל בנייה.

import { createSite } from "./theme/site"

const repository = "mta-notes/kaplat"

const site = await createSite({
  name: 'כפל"ת',
  repository,
  baseUrl: "mta-notes.github.io/kaplat",
  // טרמינל, על אינדיגו.
  icon: "square-terminal",
  color: "#4f46e5",

  hero: {
    eyebrow: "סיכומי הקורס, סמסטר ב' 2026",
    title: 'כפל"ת,',
    titleAccent: "מהקוד ועד הפרודקשן.",
    lead: "Git, ארכיטקטורת לקוח־שרת, טסטים, לוגים, DevOps ובינה מלאכותית. כל החומר של הקורס, מסודר לפי נושאים, עם קישורים בין הנושאים.",
    primary: { text: "להתחיל לקרוא" },
    secondary: { text: "הקוד ב-GitHub", href: `https://github.com/${repository}`, icon: "github" },
  },
})

export default site.config
export const layout = site.layout
