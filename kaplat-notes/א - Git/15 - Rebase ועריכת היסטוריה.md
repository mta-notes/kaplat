---
publish: false
url: git/15-rebase
---
# חלק 15: Rebase ועריכת היסטוריה

## 15.1 למה בכלל לשכתב היסטוריה?

בפרק הקודם השלמנו Pull Request, עדכנו את `main` ומחקנו את ענף ה־feature שכבר סיים את תפקידו. אבל העבודה הבאה מתחילה מיד: אתם פותחים ענף חדש, יוצרים עליו כמה קומיטים, ובינתיים `main` ממשיך להתקדם בזכות עבודה של אנשים אחרים. השינויים שלכם עדיין טובים, אך הם יושבים על נקודת התחלה ישנה.

כבר יש לנו פתרון בטוח ומוכר: אפשר למזג את `main` אל ענף העבודה. לפעמים זה בדיוק הדבר הנכון. אבל לפני שפרסמנו את הענף, ייתכן שנעדיף להציג את סדרת הקומיטים שלנו כאילו התחילה מן הקצה העדכני של `main`. כך נקבל סדרה לינארית שקל לקרוא ולבדוק, ולא ניצור merge commit שמטרתו היחידה היא לעדכן ענף פרטי קצר.

הפעולה הזאת נקראת **שכתוב היסטוריה**. השם נשמע דרמטי, אבל הרעיון פשוט: Git אינו עורך קומיטים קיימים. הוא יוצר קומיטים חדשים שמייצגים את העבודה שבחרנו לשמור, ואז מזיז את הענף אל הסדרה החדשה. הקומיטים הישנים אינם עוד ההיסטוריה שאליה הענף מצביע.

*`rebase` הוא החלה מחדש של סדרת קומיטים על גבי בסיס אחר.* הוא אינו גרסה טובה יותר של `merge`, וגם לא תחליף אוטומטי לכל מיזוג. אלה שני כלים שמספרים את ההיסטוריה בצורה שונה: `merge` מחבר קווי היסטוריה קיימים; `rebase` בונה מחדש קו אחד על בסיס חדש.

הכלל המעשי שילווה אותנו לאורך הפרק הוא זה: **מסדרים בחופשיות היסטוריה פרטית; לא משכתבים היסטוריה שאנשים אחרים כבר בנו עליה בלי תיאום מפורש.**

## 15.2 מה Rebase באמת עושה

נחזור למאגר `pokemon-app`. בסוף פרק 14, `main` ו־`origin/main` הצביעו ל־`d84f210`. מאז פתחנו את `feature/filter-shortcuts` ויצרנו עליו שני קומיטים. בזמן שעבדנו, נוסף ל־`origin/main` קומיט אחר בשם `Improve loading feedback`.

התרשים הבא מציג את המצב לפני הפעולה. כל סימון הוא קומיט, והקווים מציגים את קשרי ההיסטוריה מן הבסיס אל נקודות הקצה:

```mermaid
gitGraph
    commit id: "d84f210: Shared base"
    branch origin/main
    checkout origin/main
    commit id: "e19b6a4: Loading feedback"
    checkout main
    branch feature/filter-shortcuts
    checkout feature/filter-shortcuts
    commit id: "2b5e9f0: Add shortcuts"
    commit id: "7d3c8a1: Document shortcuts"
```

לשני הקווים יש הורה משותף, `d84f210`. אם נריץ `git rebase origin/main` כאשר ענף ה־feature פעיל, Git יזהה את הקומיטים שנמצאים בענף שלנו ואינם נמצאים ב־`origin/main`, יניח זמנית את העבודה שלהם בצד, ויחיל אותה מחדש — קומיט אחר קומיט — מעל `e19b6a4`.

אחרי הפעולה הגרף ייראה כך:

```mermaid
gitGraph
    commit id: "d84f210: Shared base"
    branch origin/main
    checkout origin/main
    commit id: "e19b6a4: Loading feedback"
    branch feature/filter-shortcuts
    checkout feature/filter-shortcuts
    commit id: "a8e70b3: Add shortcuts"
    commit id: "6c41d29: Document shortcuts"
    checkout main
```

`a8e70b3` ו־`6c41d29` הם **קומיטים חדשים**. הם מבטאים את השינויים של הקומיטים הישנים, אבל מזהיהם שונים לפחות מפני שההורה שלהם השתנה. גם ה־snapshot המלא שלהם עשוי להיות שונה: הוא כולל עכשיו את התוכן העדכני של הבסיס, ואולי גם החלטות שקיבלנו בעת פתרון קונפליקט.

שימו לב למה לא זז: `origin/main` נשאר במקום, וגם `main` המקומי לא התעדכן מעצמו. `rebase` שינה את ענף העבודה שעליו פעלנו; הוא לא מיזג אותו אל `main` ולא פרסם דבר ל־remote.

אפשר לחשוב על הפעולה כמו על העתקת שקפים למצגת מעודכנת. איננו מזיזים את השקפים הישנים עצמם. אנחנו פותחים את הגרסה החדשה של המצגת, משחזרים עליה כל שינוי לפי הסדר, ולבסוף מפנים את שם הענף אל התוצאה החדשה.

## 15.3 תרגול: מעבירים ענף לבסיס עדכני

נתחיל בבדיקת המצב. אנחנו על `feature/filter-shortcuts`, עץ העבודה וה־`Index` נקיים, ושני הקומיטים שלנו עדיין מבוססים על `d84f210`. קודם נביא מידע עדכני מן ה־remote בלי לשלב אותו אוטומטית:

```bash
git status --short
# output: No output — the Working Tree and Index are clean

git fetch origin
# output: origin/main was updated to e19b6a4

git log --oneline --graph --decorate --all -n 6
# * 7d3c8a1 (HEAD -> feature/filter-shortcuts) Document filter shortcuts
# * 2b5e9f0 Add filter keyboard shortcuts
# | * e19b6a4 (origin/main) Improve loading feedback
# |/
# * d84f210 (main) Merge pull request #42
```

`fetch` חשוב כאן מפני ש־`origin/main` הוא המידע המקומי שלנו על הענף המרוחק. בלי לעדכן אותו, אנחנו עלולים לבצע `rebase` על בסיס ישן ולחשוב בטעות שהתעדכנו.

לפני שכתוב משמעותי ניצור שם נוסף שמצביע לקצה הישן. זה אינו תנאי של Git, אבל זו רשת ביטחון זולה וברורה:

```bash
git branch backup/filter-shortcuts-before-rebase
# output: No output — another branch was created at the same commit
```

כעת נבצע את הפעולה. המטרה הצפויה היא ששני הקומיטים של ענף ה־feature יופיעו מחדש מעל `origin/main`:

```bash
git rebase origin/main
# Rebasing (1/2)
# Rebasing (2/2)
# Successfully rebased and updated refs/heads/feature/filter-shortcuts.
```

אחרי ההצלחה נבדוק גם את הבסיס וגם את סדרת הקומיטים החדשה:

```bash
git merge-base --is-ancestor origin/main HEAD
echo $?
# 0

git log --oneline --reverse origin/main..HEAD
# a8e70b3 Add filter keyboard shortcuts
# 6c41d29 Document filter shortcuts

git status --short
# output: No output
```

קוד היציאה `0` אומר ש־`origin/main` הוא ancestor של `HEAD`. כלומר, הקומיטים החדשים שלנו אכן יושבים מעל הבסיס שביקשנו. הפקודה האחרונה מאשרת שלא נשארה עבודה פתוחה בעקבות הפעולה.

המספרים בדוגמה הם מזהים מקוצרים להמחשה. אצלכם Git ייצור מזהים אחרים, מפני שהם תלויים בתוכן ובמטא־דאטה המדויקים של כל קומיט.

## 15.4 קונפליקט באמצע Rebase

`rebase` מחיל את הקומיטים בזה אחר זה. לכן קונפליקט אינו מתרחש פעם אחת בין שני קצות ענפים בלבד; Git יכול לעצור בקומיט מסוים, ולאחר שנמשיך הוא עשוי לעצור שוב בקומיט מאוחר יותר. בכל עצירה אנחנו פותרים את השאלה המקומית: איך להחיל את השינוי של הקומיט הנוכחי על הבסיס שכבר נבנה עד כה?

נניח שגם `origin/main` וגם הקומיט `Add filter keyboard shortcuts` שינו את אותו אזור ב־`search.html`. נצפה שהפעולה תיעצר ולא תשאיר היסטוריה חצי־מוכנה כאילו הכול הצליח:

```bash
git rebase origin/main
# Auto-merging search.html
# CONFLICT (content): Merge conflict in search.html
# error: could not apply 2b5e9f0... Add filter keyboard shortcuts
```

עכשיו נבדוק היכן נעצרנו ומהו הקומיט ש־Git ניסה להחיל:

```bash
git status --short
# UU search.html

git show --stat --oneline REBASE_HEAD
# 2b5e9f0 Add filter keyboard shortcuts
#  search.html | 8 +++++---
```

פותרים את סימוני הקונפליקט ב־`search.html`, משאירים בקובץ את התוצאה הרצויה, ואז מסמנים שהקובץ פתור. לפני ההמשך נריץ את הבדיקות של הפרויקט, מפני שפתרון טקסטואלי אינו מבטיח שהתוצאה נכונה מבחינה התנהגותית:

```bash
git add search.html

npm test
# Tests: 24 passed, 24 total

git rebase --continue
# Successfully rebased and updated refs/heads/feature/filter-shortcuts.
```

`git rebase --continue` ממשיך מן הקומיט שבו עצרנו. אם הודעת הקומיט דורשת אישור, Git עשוי לפתוח את העורך לפני יצירת הקומיט החדש.

אם במהלך הפתרון הבנתם שכל הפעולה הייתה טעות, אל תנסו לנחש לאיזה קומיט לעשות `reset`. הפקודה המפורשת מחזירה את הענף ואת `HEAD` למצב שבו היו בתחילת ה־`rebase`:

```bash
git rebase --abort
# output: The rebase was canceled and the branch returned to its starting point
```

קיימת גם `git rebase --skip`, שמדלגת על הקומיט הנוכחי וממשיכה לבא אחריו. זו אינה פקודת "פתור לי את הקונפליקט": היא עלולה להשמיט שינוי מן ההיסטוריה החדשה. השתמשו בה רק אם בדקתם והחלטתם במפורש שהשינוי של הקומיט כבר קיים בבסיס או שאינכם רוצים אותו עוד.

> [!note] למה `ours` ו־`theirs` מרגישים הפוכים בזמן Rebase?
> ב־`rebase` צד `ours` הוא הסדרה שנבנתה עד כה מעל ה־upstream, ואילו `theirs` הוא הקומיט מענף העבודה שמוחל כרגע. זו נקודת מבט שונה מזו של `merge` רגיל. לכן אל תבחרו צד רק לפי השם; בדקו את התוכן ואת `REBASE_HEAD`.

## 15.5 Rebase אינטראקטיבי: מסדרים סדרת קומיטים

`rebase` רגיל משנה את הבסיס ושומר על סדר הקומיטים שנבחרו. **Interactive rebase** מוסיף שלב תכנון: Git פותח רשימת משימות ומאפשר לנו לבחור מה יקרה לכל קומיט. כך אפשר לשנות הודעות, לסדר מחדש קומיטים, לאחד אותם, לעצור לעריכת תוכן או להסיר קומיט שאינו שייך לסדרה.

נניח שאחרי ה־`rebase` הרגיל הוספנו קומיט שלישי בשם `Fix filter shortcut focus`. אנחנו רוצים לאחד אותו עם הקומיט הראשון, ובאותה הזדמנות לשפר את הודעת התיעוד. נפתח את כל הקומיטים שמעל `origin/main`:

```bash
git rebase -i origin/main
# output: An editor opened with the list of commits to edit
```

הרשימה מופיעה מן הקומיט הישן אל החדש — הכיוון ההפוך לתצוגת ברירת המחדל של `git log`. בתחילה היא תיראה כך:

```text
pick a8e70b3 Add filter keyboard shortcuts
pick 6c41d29 Document filter shortcuts
pick 9f2a640 Fix filter shortcut focus
```

נערוך אותה כך:

```text
pick a8e70b3 Add filter keyboard shortcuts
fixup 9f2a640 Fix filter shortcut focus
reword 6c41d29 Document filter shortcuts
```

הזזנו את קומיט התיקון מיד אחרי הקומיט שאליו הוא שייך, והחלפנו את הפקודה שלו ל־`fixup`. Git יצרף את התוכן שלו לקומיט הראשון ויוותר על הודעת `Fix...`. את קומיט התיעוד סימנו כ־`reword`, ולכן Git יעצור כדי שנוכל לשנות את ההודעה ל־`Explain filter keyboard shortcuts` בלי לשנות את תוכנו.

התרשימים מציגים את המעבר משלושה קומיטים מקומיים לשני קומיטים נקיים יותר. לפני העריכה:

```mermaid
gitGraph
    commit id: "Base"
    branch feature/filter-shortcuts
    checkout feature/filter-shortcuts
    commit id: "Add shortcuts"
    commit id: "Document shortcuts"
    commit id: "Fix shortcut focus"
```

אחרי העריכה:

```mermaid
gitGraph
    commit id: "Base"
    branch feature/filter-shortcuts
    checkout feature/filter-shortcuts
    commit id: "Add shortcuts and focus fix"
    commit id: "Explain shortcuts"
```

בסיום נקבל פלט והיסטוריה חדשים:

```bash
# Successfully rebased and updated refs/heads/feature/filter-shortcuts.

git log --oneline --reverse origin/main..HEAD
# 71ba5f8 Add filter keyboard shortcuts
# c4e2d91 Explain filter keyboard shortcuts
```

לפקודות ברשימת המשימות יש תפקידים ברורים:

- `pick` משאיר את הקומיט בסדרה.
- `reword` יוצר אותו מחדש עם הודעה שנערוך.
- `edit` עוצר אחרי החלתו כדי שנוכל לשנות תוכן, לפצל אותו או לבצע `git commit --amend`.
- `squash` מאחד אותו עם הקומיט שמעליו ברשימה ומציע לערוך הודעה משולבת.
- `fixup` מאחד את התוכן שלו עם הקומיט שמעליו ומשמיט את הודעת התיקון.
- `drop` מסיר את הקומיט מן הסדרה החדשה.

גם שינוי סדר השורות משנה את סדר ההחלה. זו פעולה חזקה, אבל היא יכולה לגרום לקומיט להסתמך על קוד שעדיין לא קיים. אם חשוב שכל נקודה בהיסטוריה תעבור בדיקות, אפשר לבקש מ־Git להריץ פקודה אחרי כל קומיט שנוצר:

```bash
git rebase -i --exec "npm test" origin/main
# output: Git stops if any test run returns an error code
```

אחרי תיקון הבעיה ממשיכים עם `git rebase --continue`. כך איננו בודקים רק את ה־snapshot האחרון; אנחנו מוודאים שגם תחנות הביניים שסידרנו נשארו שימושיות.

## 15.6 תיקון ממוקד: amend ו־autosquash

כאשר הטעות נמצאת בקומיט האחרון, אין צורך לפתוח רשימת משימות. `git commit --amend` מחליף את קומיט הקצה בקומיט חדש. אם רק ההודעה דורשת תיקון, נותנים הודעה חדשה:

```bash
git commit --amend -m "Document filter keyboard shortcuts"
# [feature/filter-shortcuts c55d620] Document filter keyboard shortcuts
```

אם שינינו תוכן, הוספנו אותו ל־`Index` ואנחנו רוצים לשמור את ההודעה הקיימת, נשתמש ב־`--no-edit`:

```bash
git add docs/shortcuts.md
git commit --amend --no-edit
# [feature/filter-shortcuts 84cd1a7] Document filter keyboard shortcuts
```

בשני המקרים הקומיט הקודם הוחלף בקומיט חדש. לכן גם `amend` שייך למשפחת פעולות שכתוב ההיסטוריה, ואותה אזהרה על היסטוריה משותפת חלה עליו.

אבל מה אם מצאנו טעות בקומיט ישן יותר, ומתכוונים לתקן אותו רק כאשר נסדר את הסדרה? במקום לכתוב ידנית הודעת `fixup!` ולקוות שהתאימה, נבקש מ־Git ליצור אותה עבור קומיט המטרה:

```bash
# After fixing src/filter.js
git add src/filter.js
git commit --fixup=71ba5f8
# [feature/filter-shortcuts f54a180] fixup! Add filter keyboard shortcuts

git rebase -i --autosquash origin/main
# Successfully rebased and updated refs/heads/feature/filter-shortcuts.
```

`--autosquash` מזהה את הסימון, מעביר את קומיט ה־`fixup` מיד אחרי קומיט המטרה ומשנה את הפעולה שלו ל־`fixup`. העורך עדיין מאפשר לנו לבדוק את התוכנית לפני הביצוע. אחרי השמירה, התיקון נטמע בקומיט המתאים והודעת הביניים נעלמת מן הסדרה.

כך נראה השינוי בגרף. לפני `autosquash`:

```mermaid
gitGraph
    commit id: "Base"
    branch feature/filter-shortcuts
    checkout feature/filter-shortcuts
    commit id: "Add shortcuts"
    commit id: "Document shortcuts"
    commit id: "fixup! Add shortcuts"
```

אחרי `autosquash`:

```mermaid
gitGraph
    commit id: "Base"
    branch feature/filter-shortcuts
    checkout feature/filter-shortcuts
    commit id: "Add shortcuts with fix"
    commit id: "Document shortcuts"
```

למקרים שבהם גם הודעת המטרה צריכה להשתנות קיימים `--fixup=amend:<commit>` ו־`--fixup=reword:<commit>`. האפשרות הראשונה מכינה תיקון תוכן והודעה; השנייה מכינה שינוי הודעה בלבד. `git commit --squash=<commit>` יוצר סימון שנועד ל־`squash`, ולכן הודעתו תשתתף בעריכת ההודעה המשולבת. אלה קיצורי דרך להכנת היסטוריה מקומית — הקומיטים אינם מתאחדים בפועל עד שמריצים `rebase` עם `--autosquash`.

## 15.7 מעבירים רק חלק מההיסטוריה עם --onto

בדרך כלל `git rebase <upstream>` בוחר גם את הבסיס החדש וגם את הגבול שממנו נאספת העבודה. לפעמים אלה שתי נקודות שונות. למשל, ענף feature נפתח מעל ענף ניסויי, אך הקומיטים שלו אינם תלויים עוד בניסוי. אנחנו רוצים להעביר רק את קומיטי ה־feature אל `main`, בלי לקחת איתם את קומיטי הניסוי.

לפני הפעולה הגרף נראה כך:

```mermaid
gitGraph
    commit id: "Main tip"
    branch experiment/new-router
    checkout experiment/new-router
    commit id: "Router experiment"
    branch feature/filter-shortcuts
    checkout feature/filter-shortcuts
    commit id: "Feature change 1"
    commit id: "Feature change 2"
```

בצורה הכללית, שלושת החלקים הם הבסיס החדש, הגבול הישן והענף שאותו מעבירים:

```bash
git rebase --onto <new-base> <old-base> <branch>
```

בתרחיש שלנו הפקודה היא:

```bash
git rebase --onto main experiment/new-router feature/filter-shortcuts
# Successfully rebased and updated refs/heads/feature/filter-shortcuts.
```

Git בוחר את הקומיטים שנגישים מ־`feature/filter-shortcuts` אך לא מ־`experiment/new-router`, ומחיל אותם מעל `main`. התוצאה היא:

```mermaid
gitGraph
    commit id: "Main tip"
    branch experiment/new-router
    checkout experiment/new-router
    commit id: "Router experiment"
    checkout main
    branch feature/filter-shortcuts
    checkout feature/filter-shortcuts
    commit id: "Feature change 1 prime"
    commit id: "Feature change 2 prime"
```

הענף הניסויי לא נמחק ולא זז. רק סדרת הקומיטים שנבחרה נבנתה מחדש מעל `main`. בגלל העוצמה של שלושת הארגומנטים, כדאי לצייר או להציג את הגרף לפני ההרצה ולנסח לעצמכם: **מאיפה אוספים, מה לא אוספים, ועל מה מניחים את התוצאה.**

## 15.8 Merge commits, פרסום וכללי בטיחות

עד עכשיו עבדנו עם סדרה לינארית. אם הטווח שאנחנו משכתבים מכיל merge commits, `rebase` רגיל אינו משמר אותם: הוא משמיט את merge commits מרשימת ההחלה ובונה בדרך כלל קו לינארי מן הקומיטים האחרים. לפעמים זה רצוי, ולפעמים מבנה ההסתעפות עצמו מספר מידע חשוב.

`--rebase-merges` מבקש מ־Git לנסות לשחזר את מבנה הענפים וליצור merge commits חדשים. גם כאן מדובר בקומיטים חדשים, ופתרונות ידניים שהיו ב־merge commits הישנים עשויים לדרוש פתרון מחדש:

```bash
git rebase --rebase-merges origin/main
# output: Git applies the commits and attempts to recreate the merge structure
```

שני הגרפים הבאים מדגישים שהצורה נשמרת בקירוב, אבל כל הצמתים שנבנו מחדש מקבלים זהות חדשה. לפני הפעולה:

```mermaid
gitGraph
    commit id: "Old base"
    branch side
    checkout side
    commit id: "Side work"
    checkout main
    commit id: "Main work"
    merge side id: "Old merge"
    commit id: "Old follow-up"
```

אחרי הפעולה:

```mermaid
gitGraph
    commit id: "New base"
    branch side-rebased
    checkout side-rebased
    commit id: "Side work prime"
    checkout main
    commit id: "Main work prime"
    merge side-rebased id: "Recreated merge"
    commit id: "Follow-up prime"
```

הדגל הזה אינו הבטחה לשכפל את ההיסטוריה הישנה ביט־לביט; הוא ניסיון לשמר את הטופולוגיה באמצעות יצירה מחדש של המיזוגים. אם אין סיבה ברורה לשמר את המבנה, עדיף להתחיל מ־`rebase` פשוט. אם המבנה חשוב, בדקו את הגרף ואת הבדיקות בקפידה אחרי `--rebase-merges`.

כעת נחזור לתרגיל הראשי. אחרי ה־`rebase` והניקוי האינטראקטיבי, נריץ בדיקות, נעדכן את `main` המקומי ב־Fast-Forward אל `origin/main`, ואז נפרסם את ענף ה־feature בפעם הראשונה:

```bash
git status --short
# output: No output

npm test
# Tests: 24 passed, 24 total

git switch main
# Switched to branch 'main'

git merge --ff-only origin/main
# Updating d84f210..e19b6a4
# Fast-forward

git switch feature/filter-shortcuts
# Switched to branch 'feature/filter-shortcuts'

git push -u origin feature/filter-shortcuts
# branch 'feature/filter-shortcuts' set up to track 'origin/feature/filter-shortcuts'.
```

הפרסום הראשון אינו דורש force: בצד המרוחק עדיין אין היסטוריה ישנה של הענף שצריך להחליף. בסיום, `main` מסונכרן עם `origin/main` ב־`e19b6a4`, והענף הפעיל `feature/filter-shortcuts` נקי ומסונכרן עם הענף המרוחק שלו. ענף הגיבוי המקומי עדיין שומר את קצה הסדרה מלפני השכתוב.

אם ענף כבר פורסם, `rebase` גורם ל־`push` רגיל להידחות כ־non-fast-forward. ברירת המחדל הבטוחה היא לעצור ולשאול: האם מישהו כבר משך את הענף או בנה עליו? האם מדיניות המאגר בכלל מאפשרת שכתוב? אם התשובה אינה ברורה — לא דורסים את הענף המרוחק.

רק כאשר הצוות תיאם את השכתוב והענף אכן בבעלותכם, אפשר לעדכן אותו באמצעות:

```bash
git push --force-with-lease origin feature/filter-shortcuts
# output: The update is accepted only if the remote state matches the lease expectation
```

`--force-with-lease` מוסיף בדיקה לפני החלפת ההיסטוריה המרוחקת, ולכן הוא בטוח יותר מ־`--force`; הוא אינו הופך שכתוב של ענף משותף לרעיון טוב ואינו מחליף תיאום. תהליכי `fetch` אוטומטיים וכללי שרת יכולים להשפיע על הבדיקה או לחסום את הפעולה, ולכן עדיין בודקים את הענף המרוחק ואת מדיניות הצוות.

הבחירה בין `merge` ל־`rebase` אינה מבחן של סדר או מקצועיות. השתמשו ב־`merge` כאשר חשוב לשמר את נקודות המפגש ואת זהות הקומיטים הקיימים. השתמשו ב־`rebase` כדי להכין סדרת קומיטים פרטית, לעדכן את הבסיס שלה או לערוך אותה לפני שיתוף. בהיסטוריה שכבר משותפת לאחרים, שמירת הקומיטים הקיימים היא בדרך כלל ברירת המחדל האחראית.

## 15.9 סיכום

1. `rebase` בוחר סדרת קומיטים, מחיל את השינויים שלהם על בסיס חדש ומפנה את הענף לקומיטים החדשים.
2. שינוי של parent, תוכן או הודעה יוצר commit חדש עם מזהה חדש; `rebase` אינו מזיז את הקומיטים הישנים עצמם.
3. בקונפליקט פותרים, מוסיפים את הקבצים ל־`Index` וממשיכים עם `git rebase --continue`; `--abort` מחזיר לנקודת ההתחלה, ו־`--skip` משמיט את הקומיט הנוכחי.
4. `git rebase -i` מאפשר לשנות סדר, לערוך הודעות ותוכן, לאחד קומיטים או להסיר אותם לפני פרסום.
5. `git commit --amend` מחליף את קומיט הקצה, ואילו קומיטי `fixup` יחד עם `--autosquash` מכוונים תיקון לקומיט מוקדם יותר בסדרה.
6. `--onto` מפריד בין הבסיס החדש, הגבול הישן והענף המועבר; `--rebase-merges` מנסה ליצור מחדש מבנה של מיזוגים במקום להפוך אותו לקו אחד.
7. אחרי כל שכתוב בודקים את הגרף, את עץ העבודה ואת התנהגות הפרויקט, ולא מסתפקים בהודעת הצלחה של Git.
8. היסטוריה פרטית אפשר לסדר בחופשיות יחסית. היסטוריה שאחרים כבר בנו עליה משכתבים רק לאחר תיאום מפורש, וגם אז מעדיפים `--force-with-lease` על פני `--force`.
