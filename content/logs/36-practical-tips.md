---
title: "טיפים פרקטיים"
group: "לוגים"
topic: 4
description: "Placeholders במקום קונקטנציה, ודחיית חישוב יקר."
---

## 4.1 לעשות Placeholders במקום קונקטנציה

כשנותנים את ההודעות שלנו, ברוב מערכות הלוגים אתם יכולים לתת אותן בשתי דרכים. הדרך הראשונה והאינטואיטיבית:

```java
// concatenation - works but problematic
log.trace("Comparing between " + formerElement + " and " + laterElement + " ...");
```

הדרך השנייה, עם **Placeholders** (כמו `printf`):

```java
// placeholders - much better
log.trace("Comparing between {} and {} ...", formerElement, laterElement);
```

איפה זה אפשרי, אני מאוד ממליץ לעבוד עם הגרסה השנייה. היא יותר אינטואיטיבית, יותר קל לכתוב, יותר קל לקרוא, יותר קל לשנות אם צריך. אבל היא גם **טובה יותר מבחינת ביצועים**.

כשאתם כותבים `"Comparing between " + formerElement + " and " + laterElement`, הקונקטנציה (חיבור המחרוזת) **קורית תמיד** - גם אם ה־TRACE כבוי. ה־JVM מבצע את כל החיבורים, יוצר אובייקט String חדש, ורק _אז_ קורא ל־`log.trace(...)`. אם ה־Level כבוי, הוא יזרוק את כל העבודה הזו. בזבזנו זמן.

לעומת זאת, עם Placeholders, הפרמוורק מקבל את ה־template ואת הפרמטרים כפי שהם, ויכול לדחות את הבנייה של המחרוזת עד שהוא יודע שההודעה באמת תיכתב. ואם TRACE כבוי, הוא פשוט לא בונה את המחרוזת. הקריאה ל־`toString()` של הפרמטרים תקרא רק אם צריך.

החיסרון: עם הרבה ארגומנטים זה יכול להיות פחות קריא, ויש מגבלה של 10 ארגומנטים.

## 4.2 דחיית חישוב יקר

נגיד שאני רוצה לכתוב לוג סופר מטורף שמכיל את כל המידע של המערכת. אני רוצה את הלוג הזה רק ב־DEBUG. אבל **עצם ההכנה של שורת הלוג** היא כבדה - היא מבלה בהרבה פיסות קוד, לוקחת זמן, מייצרת מבני נתונים גדולים בזיכרון. ואני צריך את כל המידע הזה רק ב־DEBUG.

מה יקרה אם הלוגר שלי מכוון ל־INFO? המידע אפילו לא ייצא החוצה. ובכל זאת אני כבר הכנתי אותו והגשתי אותו ל־Logger. לא חרם?

אז בכל אחד מהלוגרים אפשר לשאול `isDebugEnabled()`:

```java
// only build the heavy debug string if DEBUG is actually enabled
if (log.isDebugEnabled()) {
    log.debug(buildExpensiveDebugString());
}
```

או, יותר יפה ב־Log4j 2, להשתמש ב־Supplier (lambda):

```java
// lazy logging - the lambda is only invoked if the log level is active
log.trace("{}", () -> buildDebugString(finalI, finalJ, laterElement, formerElement, result));
```

ה־lambda הזו תופעל **רק אם** רמת TRACE פעילה. אחרת היא אפילו לא רצה.

הנה דוגמה ממוקדת מתוך BubbleSort. במקום לכתוב:

```java
// expensive: builds the string every time, even if TRACE is off
log.trace("Later (" + laterElement + ") is smaller then former (" + formerElement + ")...");
log.trace("Swapping them between " + j + " and " + i);
log.trace("Collection after swapping: " + result);
```

עדיף לכתוב:

```java
// cheap: framework builds the string only if needed
log.trace("Later ({}) is smaller then former ({})...", laterElement, formerElement);
log.trace("Swapping them between {} and {}", j, i);
log.trace("Collection after swapping: {}", result);

// or even better - lazy with a supplier
int finalI = i;
int finalJ = j;
log.trace("{}", () -> buildDebugString(finalI, finalJ, laterElement, formerElement, result));
```

עם פונקציית עזר שבונה את ה־string רק כשצריך:

```java
private <E> String buildDebugString(int i, int j, E later, E former, List<E> result) {
    StringBuilder sb = new StringBuilder();
    sb.append("Later (").append(later).append(") is smaller then former (")
      .append(former).append(")...").append("\n")
      .append("Swapping them between ").append(j).append(" and ").append(i).append("\n")
      .append("Collection after swapping: ").append(result).append("\n");
    return sb.toString();
}
```

המסר: לוגים הם קוד שרץ בתוך האפליקציה. אם כותבים אותם בלי מחשבה, הם יכולים להשפיע על ביצועים גם כשהם "כבויים".

אם זה משפטים סטרינגים פשוטים, זרקו אותם בכיף. אבל אם אתם יודעים שאתם הולכים לעשות עבודה משמעותית עבור הודעה מסוימת, תוודאו שהיא באמת הולכת לצאת החוצה.

## ראו גם

- [[logs/35-configuration-tricks#3.4  לוגים אסינכרוניים|לוגים אסינכרוניים]]: הדרך השלישית לא לחסום את האפליקציה בגלל לוגים.
- [[logs/33-architecture#2.3 רמות הלוג|רמות הלוג]]: למה לוג כבוי עדיין יכול לעלות בביצועים.
