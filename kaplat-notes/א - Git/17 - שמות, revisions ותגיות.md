---
publish: false
url: git/17-revisions-and-tags
---
# חלק 17: שמות, revisions ותגיות

## 17.1 למה מזהה אחד אינו מספיק

בפרק הקודם שילבנו את `feature/filter-shortcuts` אל `main`, מחקנו את שם ה־branch הזמני והשארנו את המאגר נקי ומסונכרן ב־`c3f8a21`. הקומיטים לא נעלמו כשמחקנו את ה־branch: הם עדיין נגישים דרך `main`, מפני שהם חלק מן ההיסטוריה שלו. אבל המקרה הזה מעלה שאלה מעשית: **איך מצביעים בדיוק על נקודה בגרף בלי להעתיק בכל פעם מזהה ארוך?**

כבר השתמשנו בשמות כמו `main`, `origin/main`, `HEAD` ו־`v0.1.0`. כולם מאפשרים לפקודות Git למצוא אובייקט, אך הם אינם אותו סוג של שם ואינם מבטיחים אותה יציבות. `main` מתקדם עם העבודה, `origin/main` מתעדכן בעת סנכרון, `HEAD` תלוי במקום שבו אנחנו עומדים, ואילו tag של release אמור להישאר על אותה נקודה.

Git מאגד את הדרכים האלה תחת שפה אחת. *Revision הוא ביטוי ש־Git יודעת לפתור לאובייקט או לקומיט מסוים; revision range מתאר קבוצת קומיטים עבור פקודות שסורקות היסטוריה.* לכן `HEAD~2`,‏ `main@{u}` ו־`v0.1.0^{}` אינם פקודות בפני עצמן. אלה שמות שאפשר למסור לפקודות כמו `git show`,‏ `git log` ו־`git diff`, וכל פקודה מפרשת את התוצאה לפי תפקידה.

בפרק הזה נלמד לקרוא את השפה במקום לנחש אותה. נתחיל מ־refs, ננוע דרך parents ו־reflog, נשווה טווחים, ולבסוף נסמן release חדש בתגית שאפשר לפרסם ולוודא.

## 17.2 מפה, כתובת וסיכה קבועה

חשבו על ה־commit graph כמפה. **מזהה אובייקט** הוא כתובת מדויקת על המפה; **ref** הוא שלט עם שם שאפשר להזיז לכתובת אחרת; ו־**revision expression** הוא הוראת ניווט כמו “ההורה השני של נקודת המיזוג”. Tag הוא שלט שנועד בדרך כלל להישאר במקום, כדי שאנשים וכלי אוטומציה יוכלו לחזור לאותה גרסה.

המזהה המלא הוא הדרך הישירה ביותר לפנות לאובייקט. במאגר שמשתמש ב־SHA-1 הוא נכתב כ־40 ספרות הקסדצימליות, ובמאגר שמשתמש ב־SHA-256 הוא ארוך יותר. בדרך כלל אפשר להשתמש בקידומת ייחודית, כגון `c3f8a21`; Git תקבל אותה רק אם אין במאגר אובייקט אחר שמתחיל באותה קידומת. לכן לא כדאי לבנות scripts על הנחה ששבעה תווים יהיו תמיד ייחודיים.

Refs מאורגנים במרחב שמות. השם הקצר נוח לאדם, והשם המלא מסיר ספק:

| השם המלא | מה הוא מייצג | דוגמה קצרה |
|---|---|---|
| `refs/heads/<name>` | branch מקומי | `main` |
| `refs/remotes/<remote>/<name>` | remote-tracking branch | `origin/main` |
| `refs/tags/<name>` | tag מקומי | `v1.4.0` |

`HEAD` הוא בדרך כלל **symbolic ref** שמצביע ל־branch הנוכחי, וה־branch מצביע לקומיט. במצב שלנו השרשרת היא `HEAD` ← `main` ← `c3f8a21`. אם השם הקצר דו־משמעי — למשל נוצרו בטעות גם branch וגם tag בשם `release` — משתמשים בשם מלא כמו `refs/heads/release` במקום לסמוך על כללי הבחירה של Git.

אפשר לראות את ה־refs דרך Git בלי לפתוח או לערוך קבצים בתוך `.git`:

```bash
git symbolic-ref HEAD
# output: refs/heads/main

git show-ref --branches --tags
# output includes: c3f8a21... refs/heads/main
# output includes: <tag-object-id> refs/tags/v0.1.0
```

`git show-ref` מציגה refs מקומיים ואת מזהי האובייקטים שאליהם הם מצביעים. ב־annotated tag המזהה שמופיע בשורה הראשונה הוא מזהה **אובייקט ה־tag**, לא בהכרח מזהה קומיט היעד; עוד מעט נקלף את השכבה הזאת במפורש.

## 17.3 אותו גרף, שמות מסוגים שונים

התרשים הבא מציג רעיון חשוב: שמות אינם חלק מן הקומיטים. הם מוצמדים לנקודות בגרף מבחוץ, ולכן אפשר למחוק branch בלי למחוק את ההיסטוריה שאליה שם אחר עדיין מגיע.

```mermaid
gitGraph
   commit id: "A"
   commit id: "B" tag: "v0.1.0"
   branch feature
   commit id: "F1"
   commit id: "F2"
   checkout main
   commit id: "C"
   merge feature id: "M"
```

לאחר המיזוג אפשר למחוק את `feature`; הקומיטים `F1` ו־`F2` נשארים אבות של `M`, ו־`main` עדיין מגיע אליהם. לעומת זאת, `v0.1.0` נשאר על `B` גם כאשר `main` ממשיך קדימה. **Branch מתאר קו עבודה נע; tag מתאר בדרך כלל נקודה שנבחרה ונשמרת.**

שם של branch אינו נשמר בתוך commit, וגם tag אינו “צובע” את כל ההיסטוריה שלפניו. שניהם refs. המשמעות של “קומיט שייך ל־branch” היא שאפשר להגיע אליו מן הקצה הנוכחי של אותו branch באמצעות קשרי parent.

כאשר רוצים לראות לא רק את השמות אלא גם את הגרף שסביבם, מוסיפים decoration ל־log:

```bash
git log --graph --oneline --decorate --all
# output: *   c3f8a21 (HEAD -> main, origin/main) Merge pull request #57
# output: |\
# output: | * 5a913bf Document filter keyboard shortcuts
# output: | * 2e74c8a Add filter keyboard shortcuts
# output: |/
# output: *   e19b6a4 ...
```

הסוגריים אינם חלק מהודעת הקומיט. הם ה־decoration: רשימת refs שמצביעים כרגע לאובייקט המוצג. הרשימה יכולה להשתנות בלי שתוכן הקומיט או מזההו ישתנו.

## 17.4 לנווט דרך parents עם `^` ו־`~`

בקו היסטוריה ישר קל לומר “הקומיט הקודם”. במיזוג יש יותר מתשובה אחת, מפני של־merge commit יש לפחות שני parents. הסימנים `^` ו־`~` נועדו לנווט בקשרים האלה, אך הם עונים על שאלות שונות.

התרשים הבא ממספר את שני ה־parents של `M` לפי הסדר שבו הם נשמרים בקומיט המיזוג. `P1` הוא קצה ה־branch שהיה פעיל בעת המיזוג; `P2` הוא קצה ה־branch שנכנס אליו.

```mermaid
gitGraph
   commit id: "A"
   commit id: "B"
   branch topic
   commit id: "T1"
   commit id: "P2"
   checkout main
   commit id: "P1"
   merge topic id: "M"
```

`M^1` הוא parent מספר 1 ו־`M^2` הוא parent מספר 2. כתיבה של `M^` בלי מספר היא קיצור ל־`M^1`. לעומת זאת, `M~3` פירושו ללכת שלושה דורות אחורה **רק דרך parent מספר 1 בכל צעד**. לכן `M~2` שקול ל־`M^1^1`, אבל הוא אינו דרך להגיע ל־parent השני.

נבדוק את קומיט המיזוג מן הפרק הקודם. אנו מצפים שה־parent הראשון יהיה `main` הישן, וה־parent השני יהיה קצה ה־feature שנכנס אליו.

```bash
git rev-parse --short 'c3f8a21^1'
# output: e19b6a4

git rev-parse --short 'c3f8a21^2'
# output: 5a913bf

git rev-parse --short 'c3f8a21~1'
# output: e19b6a4
```

המרכאות אינן חלק מן ה־revision; הן מגינות על תווים מיוחדים מפני ה־shell והופכות דוגמאות מורכבות לקלות יותר להעתקה. אפשר גם לשרשר צעדים: `HEAD~2^2` הולך פעמיים דרך parent ראשון, ואז בוחר את parent מספר 2 של הקומיט שאליו הגיע. אם באותה נקודה אין parent שני, הביטוי ייכשל — ובצדק.

הספירה מדויקת: `HEAD~0` הוא `HEAD`,‏ `HEAD~1` הוא parent ראשון אחד לאחור, ו־`HEAD~3` הוא שלושה צעדים לאחור. אין כאן ספירה של “כמה שורות הופיעו ב־log”, מפני שסדר התצוגה וגרף ה־parents הם דברים שונים.

## 17.5 שמות דינמיים ו־reflog selectors

`@` לבדו הוא קיצור ל־`HEAD`. הסיומת `@{...}` מוסיפה הקשר מקומי לשם של ref. כבר פגשנו בפרק 13 את ה־upstream; כעת אפשר לקרוא לו בלי לכתוב את שם ה־remote וה־branch:

```bash
git rev-parse --abbrev-ref HEAD
# output: main

git rev-parse --symbolic-full-name '@{u}'
# output: refs/remotes/origin/main

git rev-parse --short '@{u}'
# output: c3f8a21
```

`@{u}` הוא קיצור ל־`@{upstream}` של ה־branch הנוכחי. הוא אינו תמיד `origin/main`: התוצאה מגיעה מהגדרות ה־upstream של אותו branch. אם אין upstream מוגדר, הביטוי נכשל במקום לנחש.

ל־refs מקומיים יש בדרך כלל **reflog**, יומן שמתעד ערכים קודמים שלהם. הביטוי `main@{1}` מציין את הערך הקודם של `main` ביומן שלו, ו־`main@{yesterday}` מבקש את הערך שהיה ל־ref המקומי בזמן המתאים. זה אינו חיפוש אחר קומיטים שתאריך ה־author שלהם היה אתמול; זו שאלה על תנועת ה־ref במאגר המקומי.

לפני שמשתמשים במספר, מסתכלים ביומן, מפני שכל פעולה נוספת יכולה לשנות את המיקום הסידורי:

```bash
git reflog show main -4
# output: c3f8a21 main@{0}: merge origin/main: Fast-forward
# output: e19b6a4 main@{1}: ...

git show --no-patch --oneline 'main@{1}'
# output: e19b6a4 ...
```

`@{-1}` שייך למשפחה קרובה אך עונה על שאלה אחרת: זהו ה־branch או הקומיט שהיו checked out לפני הנוכחי. לכן `git switch -` משתמש ברעיון הזה כדי לחזור למקום הקודם. אין להחליף בין `@{-1}` לבין `HEAD@{1}`: הראשון עוקב אחר מעברים, והשני אחר ערכים קודמים של `HEAD` ב־reflog.

Reflog הוא מקומי לעותק שלכם ואינו היסטוריה משותפת שמגיעה אוטומטית ב־`push` או ב־`clone`. השתמשנו בו בפרק 11 להצלה; כאן אנחנו רואים שהוא גם חלק משפת השמות. בפרק הבא נחזור למשך החיים של רשומות ושל אובייקטים שאינם נגישים עוד.

## 17.6 לקלף tag ולוודא סוג

Revision יכול להיפתר ליותר מסוג אובייקט אחד. `main` פותר בדרך כלל לקומיט, אבל annotated tag פותר קודם לאובייקט tag שמכיל tagger, תאריך, הודעה והפניה לאובייקט אחר. הסיומת `^{}` אומרת ל־Git לקלף שרשרת של tag objects עד לאובייקט שאינו tag; הסיומת `^{commit}` דורשת שהתוצאה תהיה קומיט.

ה־tag הקיים `v0.1.0` הוא annotated. נבקש מ־Git להציג גם את ה־ref עצמו וגם את היעד המקולף:

```bash
git show-ref --tags --dereference v0.1.0
# output: <tag-object-id> refs/tags/v0.1.0
# output: <commit-id> refs/tags/v0.1.0^{}

git cat-file -t v0.1.0
# output: tag

git cat-file -t 'v0.1.0^{}'
# output: commit
```

אפשר להשתמש ב־`git rev-parse --verify` כאשר לא רוצים רק לפתור שם, אלא גם לדרוש תוצאה יחידה וסוג מתאים:

```bash
git rev-parse --verify 'v0.1.0^{tag}'
# output: <tag-object-id>

git rev-parse --verify 'v0.1.0^{commit}'
# output: <commit-id>
```

הבדיקה הראשונה מצליחה רק אם `v0.1.0` הוא tag object, ולכן lightweight tag לא יעבור אותה. הבדיקה השנייה מקלפת annotated tag אל הקומיט שאליו הוא מוביל; היא מתאימה לפעולה שחייבת לקבל commit-ish ולא blob או tree. כאשר שם revision מגיע ממשתמש או מ־script חיצוני, מוסיפים `--end-of-options` לפניו כדי ששם שמתחיל במקף לא יתפרש כדגל.

`^0` הוא קיצור שימושי ל־`^{commit}`. לעומתו, `^{}` אינו דורש דווקא קומיט: הוא רק מקלף tags. ההבחנה קטנה, אך היא מאפשרת ל־script להיכשל מוקדם עם דרישה מדויקת במקום להעביר אובייקט מהסוג הלא נכון לפקודה הבאה.

## 17.7 טווחים: מי נגיש מאיזה צד

פקודות כמו `git log` אינן משוות בהכרח שני snapshots; הן מטיילות בגרף ובונות **קבוצת קומיטים**. לכן הטווח `A..B` אומר: כל מה שנגיש מ־`B`, פחות כל מה שנגיש מ־`A`. אפשר לקרוא אותו כ־“מה יש בצד ימין ועדיין אין בצד שמאל”.

נראה זאת על שני קווי עבודה שהתפצלו אחרי `B`:

```mermaid
gitGraph
   commit id: "A"
   commit id: "B"
   branch topic
   commit id: "T1"
   commit id: "T2"
   checkout main
   commit id: "M1"
   commit id: "M2"
```

בגרף הזה `git log main..topic` יציג את `T1` ו־`T2`. הכיוון ההפוך, `git log topic..main`, יציג את `M1` ו־`M2`. הקומיטים `A` ו־`B` נגישים משני הצדדים ולכן אינם מופיעים באף אחד משני הטווחים.

שלוש נקודות מתארות **הפרש סימטרי** עבור `git log`: קומיטים שנגישים מאחד הצדדים, אך לא משניהם. הדגל `--left-right` מסמן מאיזה צד הגיע כל קומיט.

```bash
git log --oneline --left-right main...topic
# output: < <main-only-id> M2
# output: < <main-only-id> M1
# output: > <topic-only-id> T2
# output: > <topic-only-id> T1
```

הסימן `<` מייצג את הצד השמאלי (`main`), והסימן `>` את הצד הימני (`topic`). זה שימושי לפני integration: הוא מראה מה ייחודי לכל צד בלי להציג שוב את כל ההיסטוריה המשותפת.

במאגר שלנו אפשר להשוות את `main` לענף הגיבוי שנשאר לפני ה־rebase. אנו מצפים לראות קומיטים משני הצדדים, מפני שהגיבוי מצביע לסדרה הישנה ו־`main` מגיע לסדרה החדשה ששולבה:

```bash
git log --oneline --left-right main...backup/filter-shortcuts-before-rebase
# output: < c3f8a21 Merge pull request #57
# output: < 5a913bf Document filter keyboard shortcuts
# output: < 2e74c8a Add filter keyboard shortcuts
# output: > 7d3c8a1 ...
# output: > ...
```

הטווח מודד **נגישות לפי parent links**, לא שקילות תוכן. לכן קומיט ישן וקומיט שנוצר ממנו מחדש ב־rebase יכולים להופיע בשני הצדדים גם אם ה־patch שלהם דומה. קיימים דגלים להשוואת patch-equivalence, אבל השאלה הבסיסית של `A...B` נשארת טופולוגית.

## 17.8 אותן נקודות, משמעות אחרת ב־`git diff`

כאן נמצאת אחת המלכודות החשובות בשפת Git: הנקודות אינן מכתיבות לבדן את כל המשמעות; גם הפקודה קובעת. `git log` סורקת קבוצת commits. `git diff` משווה שני מצבי קבצים.

ב־`git diff`, כתיבה של `A B` ושל `A..B` משווה את ה־tree של `A` ל־tree של `B`; שתי הצורות שקולות. אבל `git diff A...B` משווה מן ה־merge-base של `A` ו־`B` אל **הצד הימני** `B`. לכן שלוש נקודות ב־diff אינן “הפרש סימטרי”, והסדר כן חשוב.

נשתמש בגרף הקודם וננבא את התוצאה:

```bash
git diff --stat main topic
# output: changes between the snapshots at M2 and T2

git diff --stat main..topic
# output: same endpoint comparison: M2 versus T2

git diff --stat main...topic
# output: changes introduced on topic since merge-base B

git diff --stat topic...main
# output: changes introduced on main since merge-base B
```

השאלה “מה שונה כרגע בין שני הקצוות?” מתאימה ל־`git diff A B`. השאלה “מה הצד הימני שינה מאז שהתפצלנו?” מתאימה ל־`git diff A...B`. אם רוצים ניסוח מפורש שקל יותר לקרוא ב־script, אפשר להשתמש ב־`git diff --merge-base A B` עבור האפשרות השנייה.

הכלל המעשי הוא לא לזכור “שתי נקודות כך, שלוש נקודות אחרת” במנותק. שאלו תחילה אם הפקודה **בוחרת commits** או **משווה trees**, ואז קראו את הביטוי בהקשר שלה.

## 17.9 תגיות release: lightweight, annotated ו־signed

Tag נותן שם תחת `refs/tags/`. בניגוד ל־branch, Git אינה מקדמת אותו כאשר יוצרים commit חדש. אפשר להזיז או להחליף tag במפורש, אבל עבור release שפורסם זו בדרך כלל הפרת הבטחה: שני אנשים עלולים לקבל תוכן שונה תחת אותו שם גרסה.

יש שתי צורות בסיסיות:

- **Lightweight tag** הוא ref שמצביע ישירות לאובייקט, בדרך כלל קומיט. אין לו הודעה, tagger או תאריך משלו.
- **Annotated tag** מצביע לאובייקט tag עצמאי. האובייקט שומר את היעד, שם וכתובת ה־tagger, זמן והודעה; הוא יכול לכלול גם חתימה קריפטוגרפית.

לפני שיוצרים שם חדש אפשר לסנן את הרשימה הקיימת. את ה־pattern עוטפים במרכאות כדי שה־shell לא ירחיב אותו כשם קובץ:

```bash
git tag --list
# output includes: v0.1.0

git tag --list 'v1.*'
# output: (no output; no matching tags yet)
```

לסימן זמני מקומי אפשר ליצור lightweight tag:

```bash
git tag test-before-demo HEAD
# output: (no output)

git tag --points-at HEAD
# output includes: test-before-demo

git tag -d test-before-demo
# output: Deleted tag 'test-before-demo' (was c3f8a21)
```

מחקנו מיד את הסמן הזמני, כדי שלא יתערבב ברשימת תגיות ה־release של המאגר.

ל־release נעדיף annotated tag, כדי שהשם יישא גם הקשר ולא יהיה רק מצביע אילם. נציין את הקומיט במפורש כדי שלא נתייג בטעות את המקום שבו `HEAD` נמצא במקרה:

```bash
git tag -a v1.4.0 c3f8a21 -m "Pokemon app 1.4.0"
# output: (no output)

git show --no-patch v1.4.0
# output: tag v1.4.0
# output: Tagger: <name> <email>
# output: Pokemon app 1.4.0
# output: commit c3f8a21...
```

כך נקודות release נשארות על הגרף גם כאשר `main` ממשיך:

```mermaid
gitGraph
   commit id: "A"
   commit id: "B" tag: "v0.1.0"
   commit id: "C"
   commit id: "M" tag: "v1.4.0"
   commit id: "Next"
```

**Signed tag** הוא annotated tag שאובייקט ה־tag שלו נחתם. אם הפרויקט חותם releases, משתמשים ב־`-s` במקום ב־`-a`, לאחר הגדרת מנגנון החתימה והמפתח. הפקודות הבאות מציגות את החלופה הכללית; הן אינן צעד נוסף אחרי יצירת `v1.4.0` למעלה:

```bash
git tag -s <tag-name> <commit> -m "<release message>"
# output: (no output; signing tool may request authentication)

git tag -v <tag-name>
# output includes: Good signature from ...
```

Git יכולה לעבוד עם backends של OpenPGP,‏ SSH או X.509 לפי `gpg.format`. אימות מוצלח מוכיח שהחתימה מתאימה לאובייקט ולמפתח; הוא אינו מוכיח לבדו שהקוד נבדק, ושאלת האמון במפתח עדיין שייכת למדיניות ההפצה.

## 17.10 פרסום, מחיקה ותיקון של tags

יצירת tag היא מקומית. `git push` רגיל של `main` אינו מבטיח שה־tag החדש יתפרסם, ולכן מפרסמים אותו במפורש. לפני הפעולה נבדוק מה מצביע ל־release:

```bash
git tag --points-at c3f8a21
# output: v1.4.0

git push origin v1.4.0
# output: * [new tag]         v1.4.0 -> v1.4.0
```

כאשר מפרסמים branch ורוצים לצרף annotated tags חסרים שנגישים ממנו, אפשר להשתמש ב־`--follow-tags`:

```bash
git push --follow-tags origin main
# output: Everything up-to-date
```

`--follow-tags` אינו שולח כל tag מקומי: הוא מוסיף annotated tags שחסרים ב־remote ומצביעים ל־commit-ish שנגיש מן ה־refs שנדחפים. לעומתו, `git push origin --tags` מנסה לפרסם את **כל** ה־refs המקומיים תחת `refs/tags/`, כולל lightweight tags. במאגר עם תגיות ניסוי מקומיות, ההבדל הזה משמעותי.

אם גילינו שגיאת כתיב לפני הפרסום, אפשר למחוק את השם המקומי וליצור נכון:

```bash
git tag -d v1.4.0-rc1
# output: Deleted tag 'v1.4.0-rc1' (was ...)
```

מחיקה מקומית אינה מוחקת tag שכבר נמצא ב־remote. לכך נדרשת פעולה נפרדת ומפורשת:

```bash
git push origin --delete v1.4.0-rc1
# output: - [deleted]         v1.4.0-rc1
```

אחרי ש־release הופץ, עדיף בדרך כלל **לא להזיז את אותו tag** לקומיט אחר. יוצרים גרסה מתקנת בשם חדש, למשל `v1.4.1`, ומסבירים מה קרה. אם מוכרחים להחליף tag שפורסם, זו פעולה מתואמת: מוחקים או מעדכנים במפורש ב־remote, מודיעים לצרכנים, וזוכרים ש־Git אינה מחליפה אצלם בשקט tag קיים רק משום שהשרת שינה אותו.

Tag אינו remote-tracking branch. לאחר שמביאים tag הוא נמצא במרחב המקומי `refs/tags/`, בלי עותק נפרד בשם `origin/v1.4.0`. לכן שם tag שפורסם צריך להתנהג כהבטחה יציבה, לא כסמן שנע קדימה כמו branch.

## 17.11 תרגול מעשי — לקרוא ולסמן את המצב הנוכחי

נסכם את השפה בתוך המאגר שלנו. `main` פעיל, נקי ומסונכרן עם `origin/main` ב־`c3f8a21`; ה־tag הישן `v0.1.0` וענפי ה־rescue וה־backup עדיין קיימים. קודם נאמת את נקודת העמידה ואת השם המלא שלה.

```bash
git status --short --branch
# output: ## main...origin/main

git rev-parse --short HEAD
# output: c3f8a21

git rev-parse --symbolic-full-name HEAD
# output: refs/heads/main
```

כעת נשתמש ב־parents של קומיט המיזוג כדי להציג רק את סדרת ה־feature שנכנסה דרכו. הטווח מתחיל אחרי parent מספר 1 ומסתיים ב־parent מספר 2:

```bash
git log --oneline 'c3f8a21^1..c3f8a21^2'
# output: 5a913bf Document filter keyboard shortcuts
# output: 2e74c8a Add filter keyboard shortcuts
```

הפקודה אינה “פותחת” את ה־merge ואינה משנה דבר. היא בוחרת את הקומיטים שנגישים מן parent השני אך לא מן הראשון. זו דרך מדויקת לענות על השאלה “איזו סדרה נכנסה במיזוג הזה?” כאשר ההיסטוריה אכן נשמרה כהורים של merge commit.

נבדוק גם את התגית הישנה. המטרה היא לוודא שהיא annotated ושהיא מובילה לקומיט קיים:

```bash
git rev-parse --verify 'v0.1.0^{tag}'
# output: <tag-object-id>

git rev-parse --short --verify 'v0.1.0^{commit}'
# output: <release-commit-id>
```

את `v1.4.0` כבר יצרנו כ־annotated tag על קומיט המיזוג ופרסמנו **רק** אותו. כעת נוודא שהשם המקומי אכן מקלף אל `c3f8a21`; כך הבדיקה אינה תלויה במקום שאליו `HEAD` יתקדם בעתיד.

```bash
git show-ref --tags --dereference v1.4.0
# output: <tag-object-id> refs/tags/v1.4.0
# output: c3f8a21... refs/tags/v1.4.0^{}

git rev-parse --short 'v1.4.0^{commit}'
# output: c3f8a21
```

אחרי הפרסום, `main` יכול להתקדם בפרק הבא והשם `v1.4.0` ימשיך לפתור ל־release שסימנו. זו כל מטרת השפה שלמדנו: לבחור נקודה או קבוצה בגרף באופן קריא, מפורש וניתן לבדיקה — בלי לשנות את ההיסטוריה כדי רק להסתכל עליה.

## 17.12 סיכום

1. **Revision** הוא ביטוי ש־Git פותרת לאובייקט או לקומיט; **revision range** בוחר קבוצת קומיטים עבור פקודות שסורקות את הגרף.
2. מזהה מלא או קידומת ייחודית מצביעים ישירות לאובייקט. Refs מוסיפים שמות נוחים תחת מרחבים כמו `refs/heads/`,‏ `refs/remotes/` ו־`refs/tags/`.
3. `HEAD` הוא בדרך כלל symbolic ref אל ה־branch הנוכחי. `@` הוא קיצור ל־`HEAD`, ו־`@{u}` פותר ל־upstream שהוגדר בפועל.
4. `^<n>` בוחר parent מסוים; `~<n>` הולך `n` דורות דרך parent מספר 1 בלבד. `HEAD~3` הוא בדיוק שלושה צעדי parent ראשון לאחור.
5. Selectors כמו `main@{1}` ו־`main@{yesterday}` קוראים ערכים מן ה־reflog המקומי; הם אינם מסננים commits לפי תאריך היצירה שלהם.
6. `^{}` מקלף annotated tags, ו־`^{commit}` גם דורש שהתוצאה תהיה קומיט. `git rev-parse --verify` מאפשר לבדוק שם וסוג לפני שימוש.
7. ב־`git log`,‏ `A..B` בוחר את מה שנגיש מ־`B` ולא מ־`A`, ואילו `A...B` בוחר את ההפרש הסימטרי של שני הצדדים.
8. ב־`git diff`,‏ `A..B` שקול להשוואת endpoints, אך `A...B` משווה מן ה־merge-base אל `B`. משמעות שלוש הנקודות תלויה בפקודה.
9. Lightweight tag הוא ref ישיר; annotated tag הוא אובייקט עם metadata והודעה; signed tag הוא annotated tag עם חתימה שניתנת לאימות.
10. Tags נוצרים מקומית ואינם מתפרסמים בהכרח עם branch. מפרסמים tag מסוים במפורש, משתמשים ב־`--follow-tags` לפי הצורך, ונמנעים מהזזת שם release שכבר הופץ.
