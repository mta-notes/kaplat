---
title: "שכבות של טסטים"
group: "טסטים"
topic: 3
description: "Unit, Integration ו־System/E2E, לפי השכבות של המוצר."
---

כדי להבין את שכבות הטסטים, בואו נסתכל על ארכיטקטורה נפוצה של מוצר תוכנה:

```mermaid
%%{init: { "flowchart": { "rankSpacing": 30 } } }%%
graph LR
    UI[UI] --> API[API]
    API --> BL[BLL]
    BL --> DAL[DAL]
    DAL --> DB[(Database)]
```

לפי שנמשיך, בואו ניישר רגע קו עם כל המושגים:

- **UI** (קיצור של User Interface): ממשק המשתמש הוויזואלי (צד הלקוח) שאיתו המשתמש מקיים אינטראקציה ישירה.
    
- **API** (קיצור של Application Programming Interface): שכבת התקשורת שמשמשת כ"גשר" לקבלת בקשות מה־UI והעברתן לעיבוד במערכת האחורית.
    
- **BLL** (קיצור של Business Logic Layer): ה"מוח" של המערכת, בו מיושמים כל חוקי העסק, החישובים ועיבוד הנתונים המרכזי.
    
- **DAL** (קיצור של Data Access Layer): השכבה שאחראית בלעדית על התקשורת הישירה, השליפה והכתיבה של נתונים מול מסד הנתונים.
    
- **DB** (קיצור של Database): מסד הנתונים עצמו, בו כל המידע של המערכת נאגר ונשמר פיזית לטווח ארוך.

## 3.1 בדיקת יחידה (Unit Test)

בבדיקת **Unit Test** (או בעברית: בדיקת יחידה), מסתכלים על יחידה בודדת - מחלקה, מתודה, פונקציה - **ב־isolation מלא**. בידוד מוחלט. בודק אותה ורק אותה, לא שום דבר אחר שהיא קוראת לו. אם נחזור למאפיינים שראינו בפרק הקודם, אז בדיקות Unit Test הם **אוטומטיים**, **פונקציונליים**, ו־**White Box**. אנחנו רואים את הקוד, מבינים את הניואנסים, וחייבים לבדוק את כל התרחישים. נניח נבדוק רק את שכבת הנתונים:

```mermaid
%%{init: { "flowchart": { "rankSpacing": 30 } } }%%
graph LR
    UI[UI] --> API[API]
    API --> BL[BLL]
    BL --> DAL[DAL]
    DAL --> DB[(Database)]
    classDef test fill:#ffe082,stroke:#f57f17,stroke-width:3px,color:#000;
    class DAL test;
```

או נבדוק רק את שכבת ה־API:

```mermaid
%%{init: { "flowchart": { "rankSpacing": 30 } } }%%
graph LR
    UI[UI] --> API[API]
    API --> BL[BLL]
    BL --> DAL[DAL]
    DAL --> DB[(Database)]
    classDef test fill:#ffe082,stroke:#f57f17,stroke-width:3px,color:#000;
    class API test;
```

## 3.2 בדיקת אינטגרציה (Integration Test)

אפשר להעלות צעד אחד למעלה, לאחד כמה רכיבים לכדי יחידה אחת שנבדקת כמכלול. לא אכפת לי מה קורה בתוך כל רכיב בנפרד - אני בודק שהם מדברים ביניהם נכון. לדוגמה, אפשר לבדוק את שכבת ה־DAL מול ה־DB: בהינתן פקודה "שמור משתמש" - האם הוא נשמר?

```mermaid
%%{init: { "flowchart": { "rankSpacing": 30 } } }%%
graph LR
    UI[UI] --> API[API]
    API --> BL[BLL]
    BL --> DAL[DAL]
    DAL --> DB[(Database)]
    classDef test fill:#ffe082,stroke:#f57f17,stroke-width:3px,color:#000;
    class DAL,DB test;
    linkStyle 3 stroke:#f57f17,stroke-width:3px;
```

בהמשך למאפיינים שראינו בפרק הקודם, אז בדיקות integration test הם Black Box (אפשר לבדוק גם היבטים פונקציונליים וגם non-functional).

## 3.3 בדיקת System Test ו־E2E

בדיקה של המערכת כולה - לפעמים מה־API דרך כל השכבות ועד הDB, ולפעמים כולל גם את ה־UI (ואז זה נקרא **End-to-End**). היום יש כלים שמאפשרים לכתוב קוד שממש "לוחץ כפתורים" בממשק ומוודא מה קורה על המסך.

```mermaid
%%{init: { "flowchart": { "rankSpacing": 30 } } }%%
graph LR
    UI[UI] --> API[API]
    API --> BL[BLL]
    BL --> DAL[DAL]
    DAL --> DB[(Database)]
    classDef test fill:#ffe082,stroke:#f57f17,stroke-width:3px,color:#000;
    class UI,API,BL,DAL,DB test;
    linkStyle 0,1,2,3 stroke:#f57f17,stroke-width:3px;
```

> [!warning] שימו לב!
> כולם בתעשייה מסכימים מה Unit Test אומר. אבל, כל חברה מגדירה אחרת את בדיקות ה־Integration, System ו־E2E. כשתצאו לעבוד, אל תניחו שאתם יודעים - תבדקו מה הכוונה אצלם.

## ראו גם

- [[testing/29-java-example|דוגמה מלאה ב־Java]]: Unit Test אמיתי, צעד אחרי צעד.
- [[client-server/22-server-side|ארכיטקטורת צד שרת]]: שכבת ה־API מקרוב: Endpoints ומעטפת שרת.
- [[devops/43-cd#4.3 הסביבות: Sandbox, Staging, Production|הסביבות]]: איפה רצים טסטי System ו־E2E לפני הפרודקשן.
