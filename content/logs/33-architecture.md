---
title: "לוגר, רמות, אפנדרים ו־Layout"
group: "לוגים"
topic: 4
description: "הארכיטקטורה הבסיסית, רמות הלוג, הקונפיגורציה, האפנדרים וה־Layout."
---

## 2.1 הארכיטקטורה הבסיסית

```mermaid
graph TD
    Code["Application Code"] -->|"log.info(...)"| Logger
    Logger --> Appender1["Appender<br/>(Console)"]
    Logger --> Appender2["Appender<br/>(File)"]
    Logger --> Appender3["Appender<br/>(Database)"]
    Appender1 --> Layout1["Layout"]
    Appender2 --> Layout2["Layout"]
    Appender3 --> Layout3["Layout"]
```

ה־**Logger** הוא האובייקט המרכזי שאיתו אתם עובדים בקוד. אתם שולחים אליו הודעות, והוא יודע מה לעשות איתן. יכולים להיות לכם הרבה לוגרים שונים באפליקציה - כל אחד לאזור אחר בקוד.

ה־**Appender** מייצג יעד - לאן אני רוצה שהלוג יגיע. לוגר אחד יכול להיות מחובר לכמה אפנדרים בו־זמנית, וכמה לוגרים יכולים להיות מחוברים לאותו אפנדר. יחס של רבים לרבים.

ה־**Layout** (נקרא גם Formatter) אחראי על הפרזנטציה - איך המידע מוצג. אם כותבים לקובץ טקסט, הוא מגדיר את מבנה השורה. אם כותבים ל־DB, הוא ממפה את השדות לעמודות הטבלה.

כל הקונסטלציה הזו יושבת בקובץ **קונפיגורציה** - XML, YAML, JSON, או כל פורמט שהפרמוורק תומך בו. אפשר גם להגדיר הכל בקוד, אבל מקובל לעבוד עם קבצי קונפיגורציה.

> [!TLDR] אמל"ק
> - **Logger** - אובייקט מרכזי שאיתו עובדים בקוד.
> - **Appender** - יעד הלוג (קונסול/קובץ/DB).
> - **Layout / Formatter** - אחראי על איך המידע מוצג.
> - הכל מוגדר בקובץ קונפיגורציה (XML/YAML/JSON) ולא בקוד.

## 2.2 איך כותבים לוג?

הערה: **כל** הדוגמאות שנראה מעכשיו ועד סוף הקובץ יהיו בשפת **Java** עם הפריימורק של **Log4j 2**.

בכל פרמוורק יהיה לכם **LogManager** - מישהו שרואה את כל התמונה מלמעלה ומחזיק את כל הלוגרים. דרכו מבקשים לוגר לפי שם:

```java
// requesting a logger by name
Logger logger = LogManager.getLogger("com.example.MyClass");
logger.info("Hello from the logger!");
```

הלוגרים הם **סינגלטונים לפי שם** - כלומר, בכל מקום במערכת יש בדיוק לוגר אחד בשם `com.example.MyClass`. אם תבקשו אותו מ־10 מקומות שונים, תקבלו את אותו אובייקט.

הסטנדרט שהתפתח הוא לקרוא ללוגר **בשם המחלקה שבה הוא חי**:

```java
// using the class itself as the logger name
Logger logger = LogManager.getLogger(Main.class);
```

הסיבה: כשרואים שגיאה בלוג, השם של הלוגר נותן מיד קצה חוט - מאיפה בקוד הגיעה השורה הזו.

> [!TLDR] אמל"ק
> 
> - `LogManager` מחזיק את כל הלוגרים, מחזיר לוגר לפי שם דרך `getLogger`.
> - הלוגרים הם עם אותו שם בכל מקום במערכת.
> - הקונבנציה המקובלת: לקרוא ללוגר בשם המחלקה, כך כשרואים שגיאה בלוג מיד יודעים מאיפה היא הגיעה.

## 2.3 רמות הלוג

כל שורת לוג שמוציאים החוצה חייבת להיות מתויגת עם "קטגוריה", או באנגלית **Level**. ברוב מוחלט של הפריימוורקים שתעבדו איתם תמצאו את 6 הרמות הללו, שמסודרות מהקריטי והחמור ביותר, ועד למפורט וה"חפרני" ביותר.

הנה הפירוט המלא:

| **רמת לוג**  | **מתי נשתמש ומה המשמעות?**                                                                                                                                                                                                                                                        |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🔴 **FATAL** | **תקלה קריטית שאי אפשר להתאושש ממנה.** המערכת קורסת או חייבת לעצור את הפעילות מיד. לדוגמה: "הצילו! מחקתי את כל הדאטאבייס!", קריסה של השרת בגלל חוסר זיכרון, או חוסר יכולת מוחלט להתחבר למסד הנתונים בזמן עליית המערכת. אין דרך חזרה.                                              |
| 🔴 **ERROR** | **תקלה או שגיאה שקרתה, אבל המערכת עדיין חיה.** מדובר בבעיה שהפריעה לפעולה מסוימת, אך המערכת כישות יכולה להמשיך לתפקד. לדוגמה: בקשת רשת של משתמש ספציפי נכשלה, שגיאת 500 ב־API בגלל חריגה (Exception) שטופלה, או קובץ הגדרות שהיינו צריכים לקרוא ממנו לא נמצא.                     |
| 🟡 **WARN**  | **לא תקלה, אבל משהו חריג שכדאי לדעת עליו.** משהו קרה ששווה להעיף בו מבט, ואולי יעיד על בעיה עתידית. לדוגמה: יוזר שבדרך כלל סוחר באלף שקלים ביום, פתאום ביצע עסקה של עשרת אלפים, או ניסיון התחברות ל־DB שלקח 4 שניות במקום 200 מילישניות.                                          |
| 🟢 **INFO**  | **מידע שגרתי ורגיל.** הקטגוריה להודעות שנועדו להראות שהתהליכים המרכזיים רצים כצפוי ולתת "דופק" למערכת. לדוגמה: "השרת עלה בהצלחה על פורט 8080", "משתמש חדש נרשם למערכת", או "תהליך גיבוי לילי הושלם בהצלחה".                                                                       |
| 🔵 **DEBUG** | **הודעות לצרכי דיבוג תוך כדי פיתוח.** הקטגוריה שלנו, המתכנתים. כאן נכנסים כל הפרטים שעוזרים לנו להבין מה קרה בקוד ואיך זורמת הלוגיקה הפנימית. לדוגמה: באלגוריתם מיון נציג את האינדקסים שאנחנו עומדים להחליף, או נדפיס את אובייקט ה־JSON שקיבלנו מהקליינט לפני שאנחנו מעבדים אותו. |
| ⚪ **TRACE**  | **הכל מהכל, כל פרט אפשרי.** הרמה הכי מפורטת שיש. אם בדרגת DEBUG הדפסנו "החלפתי i=3 עם j=7", ב־TRACE נדפיס את כל המערך לפני ואחרי כל איטרציה בלולאה, או נדפיס כל כתובת זיכרון שמנוהלת באותו רגע. משתמשים בזה כשיש באג סופר־חמקמק וצריך לעקוב אחרי כל מיקרו־צעד של התוכנית.         |

הנה דוגמה קטנה לקוד שמדגים שימוש בכל רמות הלוג:

```java
public class Main {

    private static Logger logger = LogManager.getLogger(Main.class);

    public static void main(String[] args) {
        logger.trace("This is a trace message");
        logger.debug("This is a debug message");
        logger.info("This is a info message");
        logger.warn("This is a warn message");
        logger.error("This is a error message");
        logger.fatal("This is a fatal message");
    }
}
```

כמעט בכל מערכת תמצאו לפחות DEBUG, INFO, WARN ואיזשהו מייצג לשגיאה (ERROR או FATAL). זה הבסיס. TRACE לעומת זאת נדיר יותר.

___

יש איזה נקודה שהרבה נוטים לפספס - הרמה קיימת גם **על הלוגר עצמו**, לא רק על ההודעות.

ככלל: לוגר יוציא החוצה **רק הודעות מהרמה שלו ומעלה**. הודעות מרמות נמוכות יותר - פשוט יישמטו בשקט, ללא שגיאה, ללא חריגה.

לדוגמה, אם הלוגר מכוון ל־WARN:

```Java
// Won't appear
logger.debug("This will be silently ignored");
logger.info("This will also be ignored");

// Will appear 
logger.warn("This will appear");
logger.error("This will definitely appear");
logger.fatal("This is critical, will appear");
```

תיארתי [[logs/32-introduction#1.3 למה הדפסה למסך לא מספיקה?|לעיל]]  מקרה שבו כותבים עשרות שורות דיבאג כדי לעקוב אחרי הלוגיקה, מגיעים לשלב ההגשה או הפרודקשן, ומתחילים למחוק או להפוך אותן להערות כדי שלא יציפו את המערכת. ואז, כשפתאום צצה תקלה יומיים אחר כך וצריך לחקור אותה? יושבים וכותבים את כל ההדפסות האלה מחדש.

השימוש ב־Levels הוא מה שפותר לנו את זה. המערכת מאפשרת לנו לפזר כמה `logger.debug` שרק נרצה בקוד. לפני שעולים לאוויר, פשוט מכוונים את הלוגר להדפיס רק מ־`INFO` ומעלה. בבת אחת - בלי למחוק אף שורה ובלי לעטוף כל הדפסה ב־`if` - כל חפירות הדיבוג מושתקות ונעלמות מאחורי הקלעים. המערכת קורסת וצריך להבין מה קרה שם? משנים את הקונפיגורציה חזרה ל־`DEBUG`, והופ – כל המידע המפורט וההדפסות ששמנו מראש חוזרים אלינו מיד.

אגב, לפעמים תשמעו אנשים אומרים "פתח לי את הלוגים" או "סגור לי את הלוגים". הם מדברים בדיוק על זה - כיוון הלוגר לרמה גבוהה יותר (פחות הודעות) או נמוכה יותר (יותר הודעות).

> [!TLDR] אמל"ק
> - FATAL=קריסה, ERROR=שגיאה אבל המערכת חיה, WARN=חריגה, INFO=שגרתי, DEBUG=דיבוג, TRACE=הכל.
> - הרמה קיימת **גם על הלוגר עצמו** - הוא מוציא רק הודעות מהרמה שלו ומעלה.
> - הודעות ברמה נמוכה יותר נשמטות בשקט - מאפשר "לפתוח/לסגור לוגים" בלי לגעת בקוד. 

## 2.4 קונפיגורציה

הקונפיגורציה היא המקום שבו מגדירים את כל היחסים: מי הלוגרים, מה הרמה שלהם, לאיזה אפנדרים הם מחוברים. ב־Log4j 2 הפורמט הנפוץ הוא XML:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<Configuration>
    <Appenders>
        <!-- console appender - writes to screen -->
        <Console name="Console" target="SYSTEM_OUT">
            <PatternLayout pattern="%d{HH:mm:ss} [%t] %-5level %logger{36} - %msg%n"/>
        </Console>
    </Appenders>

    <Loggers>
        <!-- specific logger for our class -->
        <Logger name="com.example.Main" level="info" additivity="false">
            <AppenderRef ref="Console"/>
        </Logger>

        <!-- root logger - catches everything else -->
        <Root level="error">
            <AppenderRef ref="Console"/>
        </Root>
    </Loggers>
</Configuration>
```

נשים לב לקובץ קונפיגורציה שמדגים שליטה ברמת לוג שונה למחלקות שונות. לדוגמה, אם יש לנו מחלקה `AClassThatDoesSomething` עם המון לוגים פנימיים, וגם את `Main`, אנחנו יכולים להגדיר:

```xml
<Loggers>
    <!-- give debug-level granularity to one specific class -->
    <logger name="pukteam.course.logging.examples.basic.AClassThatDoesSomething" level="debug">
        <AppenderRef ref="Console"/>
    </logger>

    <!-- give info-level to Main -->
    <logger name="pukteam.course.logging.examples.basic.Main" level="info">
        <AppenderRef ref="Console"/>
    </logger>

    <!-- root very quiet by default -->
    <Root level="FATAL">
    </Root>
</Loggers>
```

הנקודה החשובה כאן היא שלמחלקה `AClassThatDoesSomething` מותר להוציא `DEBUG` ומעלה, ל־`Main` מותר להוציא `INFO` ומעלה, ולכל מי שלא הוגדר מפורשות הוא יהיה מאוד שקט (FATAL). ככה אפשר ממש לבחור איפה לפתוח את הברז ואיפה לסגור אותו.

___

יש שני מושגים שהרבה פעמים מתבלבלים בניהם, אז אני רוצה להקדיש דקה כדי להסביר את ההבדלים בניהם:

המושג **Log Usage** - המקום בקוד שבו **משתמשים** בלוגר ופולטים מידע. זה כשכותבים `logger.info(...)` בתוך הקוד.

המושג **Log Definition** - זה מה שלמדנו בפרק הזה, המקום בקובץ הקונפיגורציה שבו **מגדירים** את הלוגר - שם, רמה, אפנדר.

שני הדברים לא חייבים להתקיים יחד תמיד. יכול להיות Usage בלי Definition מפורש - במקרה כזה הלוגר יקבל ברירות מחדל. וכן - יכול להיות Definition בלי Usage ישיר (נראה למה זה שימושי כשנדבר על היררכיה).

> [!TLDR] אמל"ק
> 
> - בקובץ XML מגדירים: לוגרים, רמות שלהם, ואת האפנדרים שאליהם הם מחוברים.
> - אפשר רמה שונה לכל מחלקה (DEBUG למחלקה אחת, INFO לאחרת, FATAL לכל השאר).
> - **Log Usage** = הפעלת הלוגר בקוד (`logger.info(...)`).
> - **Log Definition** = הגדרתו בקובץ הקונפיגורציה - שני הדברים לא חייבים להתקיים יחד.

## 2.5 אפנדרים

תזכורת: אפנדר מייצג יעד - לאן אני רוצה שהלוג יגיע.

כל פרימוורק מגיע עם ארסנל של אפנדרים מוכנים. נדיר מאוד שתצטרכו לכתוב אפנדר בעצמכם.

**אפשרות ראשונה - Console Appender:** 

האפנדר הבסיסי ביותר - כותב למסך. גם אם אתם רוצים להדפיס למסך, תעשו את זה דרך מערכת הלוג, לא ישירות עם `println`. ככה תוכלו ליהנות מכל שאר הפיצ'רים (שעוד לא ראינו, כמו ליבל, פורמט, שליטה דינמית. יש למה לחכות!).

```xml
<!-- console appender definition -->
<Console name="ConsoleAppender" target="SYSTEM_OUT">
    <PatternLayout pattern="%d %-5level %logger{36} - %msg%n"/>
</Console>
```

___

**אפשרות שניה - File Appender:**

האפנדר שכותב לתוך קובץ. הוא הנפוץ ביותר בחיים האמיתיים.

```xml
<!-- file appender - writes to a log file -->
<File name="FileAppender" fileName="logs/application.log">
    <PatternLayout pattern="%d %-5level %logger - %msg%n"/>
</File>
```

הסטנדרט בעולמות הלוגים הוא לפתוח תמיד בmode של **append** - כלומר, להוסיף מידע בסוף הקובץ ולא למחוק ולהתחיל מחדש. הרגע שהלוגים מתחילים להיכתב לקובץ הם הופכים לנכס תפעולי אמיתי: אפשר לחפש בהם, לשמור אותם, לשלוח אותם הלאה למערכת איסוף ולנתח תקלות גם אחרי שהאפליקציה כבר נסגרה.

כדי לחבר את ה־File Appender ללוגר מסוים, פשוט מצרפים אותו כ־AppenderRef:

```xml
<logger name="pukteam.course.logging.examples.basic.AClassThatDoesSomething" level="debug">
    <AppenderRef ref="Console"/>
    <AppenderRef ref="aFileAppender"/>
</logger>
```

ככה, אותו לוגר ינתב את ההודעות שלו גם לקונסול וגם לקובץ - בלי לגעת בשורת קוד אחת.

___

**אפשרות שלישית - RollingFile Appender:**

מיועד לאפליקציות שרצות 24/7 (שרתים, שירותים). הבעיה עם File Appender רגיל היא שהקובץ גדל ללא גבול - אחרי שבועות של עבודה הקובץ יכול להיות ענקי. ה־RollingFile פותר את זה דקלרטיבית:

```xml
<!-- rolling file appender - creates new file when size exceeds 50KB -->
<RollingFile name="RollingFileAppender"
             fileName="logs/app-roller.log"
             filePattern="logs/app-%d{MM-dd-yyyy}-%i.log">
    <PatternLayout>
        <Pattern>%m%n</Pattern>
    </PatternLayout>
    <Policies>
        <!-- rotate when file reaches 50KB -->
        <SizeBasedTriggeringPolicy size="50 KB" />
    </Policies>
    <!-- keep up to 3 archived files -->
    <DefaultRolloverStrategy max="3" />
</RollingFile>
```

הרעיון פשוט: יש קובץ פעיל אחד שאליו כותבים כרגע (שזה `fileName`), ויש תבנית שאומרת איך ייקראו הקבצים הארכיוניים שיווצרו אחרי rollover (שזה `filePattern`). ה־Policy מגדיר מתי בפועל מבצעים מעבר לקובץ חדש - לפי גודל, לפי זמן, או שילוב - וה־RolloverStrategy מגדיר כמה קבצים ישנים לשמור עד שמתחילים למחוק את הוותיקים ביותר.

אחרי כמה ריצות מבנה הקבצים יראה משהו כזה:

```text
logs/
  app-roller.log
  app-04-12-2018-1.log
  app-04-12-2018-2.log
  app-04-12-2018-3.log
```

אפשר לבקש שיפתח קובץ חדש כל פעם שהקובץ מגיע לגודל מסוים, כשעברה שעה מסוימת, או כל מיני פוליסי שאנחנו מגדירים דקלרטיבית. אפשר גם להגדיר שם-תבנית לקבצים החדשים עם חותמת תאריך וספרור רץ, ולהגביל את מספר הקבצים הישנים שנשמרים. 

מה שאני רוצה שתיקחו מכאן זה ש־Logging טוב הוא לא רק "מה מדפיסים", אלא גם "איך שומרים את זה בלי להפיל את הדיסק".

___

כמעט לכל יעד שתדמיינו קיים אפנדר מוכן - HTTP, TCP Socket, תורי הודעות (Kafka, RabbitMQ), מסדי נתונים שונים, Slack, Email, ועוד. הרעיון: אם יש לכם יעד שאתם רוצים לשלוח אליו לוגים, כנראה שמישהו כבר כתב את האפנדר המתאים.

> [!TLDR] אמל"ק
> 
> - **Console Appender** - כותב למסך (גם להדפסה רגילה עדיף דרך הלוגר).
> - **File Appender** - כותב לקובץ, ב־mode של `append` (הוספה בסוף, לא מחיקה).
> - **RollingFile Appender** - לאפליקציות 24/7: פותח קובץ חדש לפי גודל/זמן ומנהל ארכיון מוגבל.
> - יש אפנדרים מוכנים כמעט לכל יעד שתדמיינו (HTTP, Kafka, Slack, Email, DB) - נדיר לכתוב חדש.

## 2.6 ה־Layout של הלוג

ה־Layout אחראי על הפורמט של ההודעה הסופית. כל אפנדר עובד עם Layout מסוים.

**אפשרות ראשונה - Pattern Layout:**

הנפוץ ביותר לפלט טקסטואלי. מגדירים תבנית עם **מקרואים** שמתחילים ב־`%`:

```
%d{HH:mm:ss} [%t] %-5level %logger{36} - %msg%n
```

ממנה תצא שורה כזו:

```
14:32:01 [main] INFO  com.example.Main - User moshe entered the system
```

הנה כמה מקרואים שימושיים: 

- ה־`%d` נותן תאריך ושעה (Date). תמיד כדאי לכלול, כי בלי חותמת זמן קשה מאוד להבין מתי קרה מה. 
- ה־`%level` או `%p` נותן את הרמה של ההודעה (INFO, WARN, ERROR...).
- ה־`%logger` נותן את שם הלוגר. אם אנחנו עובדים לפי הקונבנציה (השם הוא שם המחלקה), מיד נדע מאיפה יצאה השורה.
- ה־`%msg` נותן את ההודעה עצמה שכתבתם. 
- ה־`%t` נותן את שם ה־Thread שמפעיל את שורת הלוג.
- ה־`%n` זה פשוט ירידת שורה.

מעבר לאלה יש פרמטרים שנותנים **מידע מאוד שימושי לדיבוג**, אבל דורשים קצת יותר משאבים לייצר מהמערכת:

- ה־`%C` זה שם המחלקה (Class).
- ה־`%M` זה שם המתודה (Method).
- ה־`%F` זה שם הקובץ (File).
- ה־`%L` זה מספר השורה (Line).

בואו נראה את אותה הדוגמה שכתבתי בתחילת הפרק, אבל הפעם מקובץ קונפיגורציה אמיתי:

```xml
<Console name="Console" target="SYSTEM_OUT">
    <PatternLayout pattern="%d{HH:mm:ss.SSS} [%t] %-5p %logger - %msg%n"/>
</Console>
```

והפלט שיתקבל יהיה משהו כמו:

```text
14:21:03.417 [main] INFO  pukteam.course.logging.examples.basic.Main - This is a info message
14:21:03.418 [main] WARN  pukteam.course.logging.examples.basic.Main - This is a warn message
14:21:03.418 [main] ERROR pukteam.course.logging.examples.basic.Main - This is a error message
```

ואם רוצים יותר מידע על המיקום בקוד, אפשר להוסיף את המקרואים היקרים יותר:

```xml
<!-- includes class, method, file and line - pricey but useful in dev -->
<PatternLayout pattern="%d{HH:mm:ss.SSS} [%t] [[%C - %L - %M - %F]] %-5p %logger - %msg%n"/>
```

אגב, בחלק מסביבות העבודה, אם תשתמשו במקרו שמוסיף hyperlink לקוד, לחיצה על השורה בלוג תקפיץ אתכם ישירות לשורה בקוד שממנה יצאה. זה מגניב, אבל יקר קצת מבחינת ביצועים - אז כדאי רק בסביבת פיתוח.

___

**אפשרות שניה - JSON Layout:**

הפורמט **הנפוץ ביותר בפרודקשן**. במקום טקסט חופשי, כל הודעה מוצגת כ־JSON Object. ההגדרה בקובץ הקונפיגורציה דורשת רק החלפה קטנה:

```xml
<Console name="Console" target="SYSTEM_OUT">
    <!--<PatternLayout pattern="%d{HH:mm:ss.SSS} [%t] %-5p %logger - %msg%n"/>-->
    <JsonLayout compact="false" complete="false"/>
</Console>
```

הפלט שיצא יראה משהו כזה:

```json
{
  "timeMillis": 1524065368000,
  "thread": "main",
  "level": "INFO",
  "loggerName": "pukteam.course.logging.examples.basic.Main",
  "message": "This is a info message",
  "endOfBatch": false,
  "loggerFqcn": "org.apache.logging.log4j.spi.AbstractLogger"
}
```

היתרון הגדול: יש מערכות שלמות שקוראות קבצי לוג בפורמט JSON, מנתחות אותם, מציגות גרפים, ומאפשרות חיפוש מתקדם. קל מאוד לעבוד עם JSON פרוגרמטית - אפשר לחפש לפי שדות, לעשות aggregation לפי level, loggerName, thread, מזהה request, בלי להסתמך על parsing שברירי של strings. 

המסר הוא שלוגים לבני אדם ולוגים למכונות הם שני צרכים שונים: PatternLayout טוב לקריאה מהירה, JSON טוב לניתוח אוטומטי.

מעבר ל־JSON קיימים גם Layout של XML, YAML, CSV, HTML - כמעט כל פורמט שתדמיינו.

> [!TLDR] אמל"ק
> 
> - **Pattern Layout** - תבנית טקסטואלית עם מקרואים: `%d` (תאריך), `%level`, `%logger`, `%msg`, `%t` (thread), `%n` (ירידת שורה).
> - מקרואים יקרים אך שימושיים: `%C` (class), `%M` (method), `%F` (file), `%L` (line) - לפיתוח.
> - **JSON Layout** - הפופולרי ביותר בפרודקשן, מאפשר ניתוח אוטומטי וחיפוש לפי שדות.
> - הכלל: PatternLayout לבני אדם, JSON למכונות. קיימים גם XML/YAML/CSV/HTML.

## ראו גם

- [[logs/34-hierarchy-and-context|היררכיה של לוגרים והקשר]]: שליטה בהרבה לוגרים דרך הגדרה אחת.
- [[client-server/23-json|פורמט JSON]]: הפורמט של JSON Layout.
