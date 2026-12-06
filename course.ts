// הגדרות הקורס: הקובץ היחיד שחובה לערוך בקורס חדש. כל השאר (עיצוב, רכיבים,
// פריסה) מגיע מריפו הבסיס, mta-notes/course-kit, שנמשך ל-.theme/ בכל בנייה.

import { createSite } from "./theme/site"

const repository = "mta-notes/kaplat"

const site = await createSite({
  name: 'כפל"ת',
  repository,
  baseUrl: "mta-notes.github.io/kaplat",
  // טרמינל, על ירוק.
  icon: "square-terminal",
  color: "#15803d",

  hero: {
    lead: "ארכיטקטורת לקוח־שרת, טסטים, לוגים, DevOps ובינה מלאכותית. כל החומר של הקורס, מסודר לפי נושאים, עם קישורים בין הנושאים.",
  },
})

export default site.config
export const layout = site.layout
