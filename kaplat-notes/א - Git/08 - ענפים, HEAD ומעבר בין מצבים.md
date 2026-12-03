---
publish: false
url: git/08-branches-and-head
---
# חלק 8: ענפים, HEAD ומעבר בין מצבים

## 8.1 למה לא לעבוד תמיד על `main`?

עד עכשיו התקדמנו בקו אחד: כל `commit` חדש הצטרף לקודם, והענף `main` נע איתנו קדימה. זה מצוין כל עוד יש לנו משימה אחת. בפרויקט אמיתי, לעומת זאת, ייתכן שאנחנו מפתחים חיפוש חדש במשך כמה ימים ובמקביל צריכים לתקן כותרת קטנה בגרסה היציבה. אם כל שינוי נכנס מיד לאותו קו פיתוח, עבודה שעדיין אינה מוכנה מתערבבת בעבודה שכבר אפשר למסור.

אנחנו צריכים דרך לתת שם לנקודת מוצא, להמשיך ממנה בנפרד ולחזור אל הקו היציב בלי להעתיק את תיקיית הפרויקט. הדרך הזאת היא **ענף**. *`branch` הוא `ref` נע שמצביע אל `commit` אחד — הקצה הנוכחי של קו הפיתוח.* מן הקצה הזה אפשר ללכת דרך קשרי ה־`parent` אל כל ההיסטוריה שנגישה ממנו.

הענף אינו תיקייה נוספת, אינו עותק של הקבצים ואינו מכיל רשימת `commits`. כפי שראינו בפרק הקודם, הוא בסך הכול שם שמצביע אל `commit`. לכן יצירת ענף היא פעולה קטנה ומהירה, וכמה ענפים יכולים להצביע אל אותו `commit` בדיוק.

## 8.2 שתי סימניות: הענף ו־`HEAD`

הענף אומר **איפה נמצא קצהו של קו פיתוח**. `HEAD` אומר **באיזה קו פיתוח אנחנו עובדים כרגע**. במצב הרגיל `HEAD` הוא `symbolic ref`: הוא מצביע אל שם הענף הפעיל, ושם הענף מצביע אל `commit`.

אחרי שניצור את `feature/search` ונוסיף בו `commit`, היחסים ייראו כך:

```mermaid
gitGraph
    commit id: "C5" tag: "v0.1.0"
    commit id: "C6: Repository hygiene"
    branch feature/search
    checkout feature/search
    commit id: "C7: Search"
```

התרשים מראה שני דברים שונים. `main` נשאר ב־`C6`, ואילו `feature/search` התקדם ל־`C7`. מאחר ש־`HEAD` מצביע אל `feature/search`, ה־`commit` הבא שניצור יקדם את `feature/search` — לא את `main`. בתוך `C7` עצמו לא כתוב שהוא "שייך" לענף מסוים; ההשתייכות נוצרת מן ה־refs ומן הנתיבים בגרף.

למעבר בין ענפים יש גם השפעה על שלושת האזורים שכבר הכרנו. Git משנה את `HEAD`, מתאים את ה־`Index` לקצה ענף היעד ומעדכן את הקבצים ה־tracked ב־`Working Tree` לפי הצורך. הוא אינו חייב למחוק ולבנות מחדש את כל התיקייה: הוא מעדכן את מה שנדרש, ומנסה להגן על שינויים מקומיים מפני דריסה.

## 8.3 תרגול מעשי — יוצרים קו פיתוח לחיפוש

נמשיך מן המאגר `pokemon-app` שהשארנו נקי בסוף הפרק הקודם. `main` מצביע אל הקומיט השישי, ו־`v0.1.0` עדיין מצביע אל הקומיט החמישי. לפני יצירת ענף נוודא מאין אנחנו יוצאים:

```bash
git status --short --branch
# output: ## main

git branch -v
# output: * main 8f31d2a Configure local files to ignore
```

הכוכבית מסמנת את הענף הפעיל. מזהה הקומיט המקוצר הוא דוגמה בלבד; אצלכם הוא יהיה שונה. כעת ניצור ענף ונעבור אליו בפעולה אחת:

```bash
git switch -c feature/search
# output: Switched to a new branch 'feature/search'

git branch -v
# output: * feature/search 8f31d2a Configure local files to ignore
# output:   main           8f31d2a Configure local files to ignore
```

הדגל `-c` הוא קיצור של `--create`. שני הענפים מצביעים כרגע לאותו `commit`, ולכן עצם היצירה לא העתיקה קבצים ולא שינתה את תוכנם. רק `HEAD` עבר אל השם החדש.

לעיתים נרצה לקבוע במפורש את נקודת ההתחלה, בלי לסמוך על הענף הפעיל. התחביר הוא `git switch -c <new-branch> <start-point>`. לדוגמה, הפקודה הבאה תיצור ענף ישירות מן הקצה של `main`, גם אם כרגע אנחנו נמצאים במקום אחר:

```bash
git switch -c fix/card-title main
# output: Switched to a new branch 'fix/card-title'
```

בתרגול שלנו אין עדיין צורך לעבוד בענף התיקון. חזרו עם `git switch feature/search`; הענף הזמני יישאר במקומו, ובהמשך הפרק נמחק את הסימנייה הזאת בבטחה.

כעת הוסיפו בעורך קובץ בשם `search.html` ועדכנו את `index.html` כך שיקשר אליו. לפני שניצור `commit`, אנחנו צופים שהשינויים יופיעו רק ב־`Working Tree`:

```bash
git status --short
# output:  M index.html
# output: ?? search.html

git add index.html search.html
git commit -m "Add Pokémon searches"
# output: [feature/search 4b2a901] Add Pokémon searches
# output:  2 files changed, 14 insertions(+)
# output:  create mode 100644 search.html
```

עכשיו נבחן את הגרף ואת ה־refs יחד. אנחנו מצפים שהענף הפעיל התקדם לקומיט החדש, בעוד `main` נשאר בקומיט שממנו יצאנו:

```bash
git log --oneline --decorate --graph --all -3
# output: * 4b2a901 (HEAD -> feature/search) Add Pokémon searches
# output: * 8f31d2a (main) Configure local files to ignore
# output: * a14c0e8 (tag: v0.1.0) ...
```

זהו בדיוק הרגע שבו הענפים נעשו שונים. `feature/search` מאפשר להגיע אל `4b2a901` ומשם אל כל אבותיו. `main` עדיין מתחיל ב־`8f31d2a`, ולכן הקומיט החדש אינו נגיש ממנו.

נעבור חזרה אל הענף הראשי. לפני הפקודה אנחנו צופים ש־`HEAD` יעבור ל־`main`, שה־`Index` יתאים ל־`main`, וש־`search.html` ייעלם מעץ העבודה מפני שהוא אינו קיים בקצה של `main`:

```bash
git switch main
# output: Switched to branch 'main'

git status --short --branch
# output: ## main
```

הקומיט לא נמחק: `feature/search` עדיין מצביע אליו. אם נריץ `git switch feature/search`, הקובץ יחזור, מפני ש־Git יתאים שוב את עץ העבודה ל־snapshot שבקצה הענף הזה.

## 8.4 מעבר כשיש שינויים פתוחים

קל לחשוב ש־Git דורש תמיד `Working Tree` נקי לפני מעבר, אבל הכלל מדויק יותר: **אפשר לעבור עם שינויים מקומיים כל עוד המעבר אינו מסכן אותם**. אם ענף היעד דורש תוכן אחר באותו נתיב ששינינו מקומית, Git יעצור במקום לנחש מה רצינו.

נניח שאנחנו על `main` ושינינו מקומית את `index.html`, בלי להוסיף את השינוי ל־`Index`. `feature/search` כבר מכיל גרסה אחרת של אותו קובץ. לכן אנו צופים שהמעבר ייכשל והשינוי המקומי יישאר במקומו:

```bash
git status --short
# output:  M index.html

git switch feature/search
# output: error: Your local changes to the following files would be overwritten by checkout:
# output: 	index.html
# output: Please commit your changes or stash them before you switch branches.
# output: Aborting
```

הכישלון הוא מנגנון הגנה, לא `conflict`: המעבר כלל לא בוצע. `HEAD`, ה־`Index` ועץ העבודה נשארו כפי שהיו לפני הפקודה. בשלב זה בדקו את השינוי והחליטו מה משמעותו. אם זו יחידת עבודה קוהרנטית ששייכת ל־`main`, אפשר ליצור לה `commit`. אם העבודה עדיין חלקית, בפרק 12 נלמד לשמור אותה זמנית באמצעות `stash`. מחיקה של שינוי היא החלטה נפרדת, ורצוי לבצע אותה רק לאחר שבדקתם את `git diff` והשתכנעתם שאינכם זקוקים לו.

כדי להמשיך בתרגיל, החזירו בעורך את `index.html` לתוכן שהיה לפני העריכה וודאו ש־`git status --short` אינו מציג דבר. כעת צרו בעורך קובץ מקומי חדש בשם `ideas.md`, שעדיין אינו tracked. מכיוון שאין קובץ כזה בענף היעד, Git יכול לעבור בלי לדרוס אותו:

```bash
git status --short
# output: ?? ideas.md

git switch feature/search
# output: Switched to branch 'feature/search'

git status --short
# output: ?? ideas.md
```

`ideas.md` עבר איתנו מפני שקובץ untracked עדיין אינו חלק משום snapshot ואינו "שייך" לענף. אילו ענף היעד הכיל קובץ tracked באותו נתיב, Git היה מסרב למעבר כדי לא לדרוס את הקובץ המקומי. זו סיבה טובה לבדוק `git status` לפני מעבר ולא להניח שכל קובץ שרואים בעורך נשמר בענף הנוכחי.

מחקו בעורך את `ideas.md` וסיימו עם עץ עבודה נקי. אין צורך ליצור `commit` רק כדי לאפשר מעבר: קודם מחליטים אם השינוי שלם ולאיזה קו פיתוח הוא שייך, ורק אחר כך בוחרים אם ליצור `commit`, לשמור אותו זמנית או לוותר עליו.

## 8.5 `git switch` ו־`git checkout`

במאגרים, במדריכים ובתסריטים ותיקים תפגשו לעיתים קרובות את `git checkout`. הפקודה הזאת מסוגלת גם לעבור בין ענפים וגם להחליף תוכן של נתיבים, ולכן אותה מילה מתארת כמה פעולות שונות. `git switch` ממוקדת במעבר בין ענפים וביצירתם, ולכן היא ברורה יותר ללמידה ולעבודה יומיומית.

אלה המקבילות החשובות לפרק הזה:

| מטרה | הפקודה הממוקדת | התחביר הנפוץ עם `checkout` |
|---|---|---|
| מעבר לענף קיים | `git switch feature/search` | `git checkout feature/search` |
| יצירה ומעבר | `git switch -c feature/search` | `git checkout -b feature/search` |
| מעבר ישיר לקומיט | `git switch --detach <commit>` | `git checkout <commit>` |
| חזרה למקום הקודם | `git switch -` | `git checkout -` |

בכל הנוגע לענפים, שתי המשפחות מעדכנות את `HEAD`, את ה־`Index` ואת עץ העבודה לפי אותם עקרונות הגנה. נעדיף מכאן את `git switch`, אך חשוב לזהות את `git checkout <branch>` כשקוראים הוראות קיימות. כאשר `checkout` מקבלת גם נתיב, משמעותה יכולה להיות אחרת; לכן לא מריצים פקודת `checkout` לא מוכרת לפני שמבינים אם היא מחליפה ענף או תוכן של קובץ.

## 8.6 `Detached HEAD` הוא מצב, לא תקלה

עד עכשיו `HEAD` הצביע אל ענף. לפעמים נרצה לבקר ב־`commit` ישן כדי להריץ בדיקה, לקרוא קוד היסטורי או להתחיל ניסוי מנקודה קודמת. במקרה כזה אפשר להפנות את `HEAD` ישירות אל `commit`, בלי שם ענף באמצע. זהו *`Detached HEAD` — מצב שבו `HEAD` מצביע ישירות אל `commit` במקום להיות `symbolic ref` לענף.*

נחזור ל־`main` ונבקר בגרסה שסומנה קודם באמצעות `v0.1.0`:

```bash
git switch main
# output: Switched to branch 'main'

git switch --detach v0.1.0
# output: HEAD is now at a14c0e8 ...

git status --short --branch
# output: ## HEAD (no branch)

git branch --show-current
# output: [no output]
```

כך נראה ההבדל בין המצב הרגיל למצב המנותק:

```mermaid
flowchart TD
    H1["Attached HEAD"] --> M["main"]
    M --> C6["C6"]
    H2["Detached HEAD"] --> C5["C5"]
    T["v0.1.0"] --> C5
    C6 -->|parent| C5
```

`main` לא זז לאחור, והתגית לא השתנתה. רק `HEAD` עבר ישירות ל־`C5`, ועץ העבודה הותאם ל־snapshot שלו. אפשר להסתכל, להריץ בדיקות ולחזור עם `git switch main` או `git switch -`. כל עוד לא יצרנו עבודה חדשה, אין כאן דבר שצריך "לתקן".

אפשר גם ליצור `commits` במצב הזה. Git ייצור אותם כרגיל ויקדם את `HEAD`, אבל אין ענף שנע איתם. לכן לפני שעוזבים עבודה שרוצים לשמור, נותנים לקומיט שם באמצעות ענף. לדוגמה, הוסיפו בעורך את `old-notes.md`, ואז הריצו:

```bash
git add old-notes.md
git commit -m "Document behavior in version 0.1.0"
# output: [detached HEAD 6d5b70c] Document behavior in version 0.1.0
# output:  1 file changed, 4 insertions(+)
# output:  create mode 100644 old-notes.md

git switch -c rescue/old-notes
# output: Switched to a new branch 'rescue/old-notes'

git log --oneline --decorate -2
# output: 6d5b70c (HEAD -> rescue/old-notes) Document behavior in version 0.1.0
# output: a14c0e8 (tag: v0.1.0) ...
```

הפקודה `git switch -c` יצרה `ref` בנקודה הנוכחית וחיברה אליו את `HEAD`. העבודה אינה תלויה עוד בזכירת מזהה הקומיט. אם כבר עזבתם `commits` כאלה, אל תיבהלו ואל תריצו פעולות ניקוי; בפרק 11 נכיר את `reflog` ואת דרך השחזור המסודרת.

## 8.7 שינוי שם ומחיקה של ענף

שמו של ענף הוא סימנייה מקומית, ולכן אפשר לשנות אותו בלי לשכתב `commits`. אם הענף שרוצים לשנות הוא הפעיל, מספיק לציין את השם החדש:

```bash
git switch feature/search
# output: Switched to branch 'feature/search'

git branch -m feature/pokemon-search
# output: [no output]

git branch --show-current
# output: feature/pokemon-search
```

כדי לשנות שם של ענף אחר משתמשים ב־`git branch -m <old-name> <new-name>`. שינוי כזה מזיז את שם ה־ref המקומי, יחד עם הגדרות הענף וה־reflog שלו; הוא אינו משנה את מזהי הקומיטים. מאגרים מרוחקים ייכנסו לתמונה רק בפרק 13, ולכן כרגע אנחנו משנים שמות מקומיים בלבד.

מחיקה בטוחה נעשית עם `git branch -d`. אי אפשר למחוק את הענף שעליו נמצאים, ולכן נחזור קודם ל־`main`. ענף התיקון הזמני שיצרנו קודם עדיין מצביע בדיוק אל `main`; נשנה את שמו ונמחק אותו כדי לראות פעולה בטוחה:

```bash
git switch main
# output: Switched to branch 'main'

git branch -m fix/card-title scratch/card-title
git branch -d scratch/card-title
# output: Deleted branch scratch/card-title (was 8f31d2a).
```

המחיקה הסירה רק את ה־ref. הקומיט שאליו הוא הצביע עדיין נגיש מ־`main`, ולכן אין כאן היסטוריה שנשארה ללא שם. לעומת זאת, אם ננסה למחוק כעת את ענף החיפוש שעדיין לא שולב ב־`main`, Git יגן עלינו:

```bash
git branch -d feature/pokemon-search
# output: error: The branch 'feature/pokemon-search' is not fully merged.
# output: If you are sure you want to delete it, run 'git branch -D feature/pokemon-search'.
```

בענף מקומי שאין לו `upstream`, האפשרות `-d` דורשת שהקצה שלו כבר יהיה נגיש מ־`HEAD`; אם הוגדר `upstream`, הבדיקה נעשית מולו. `-D` עוקפת את הבדיקה ומוחקת בכוח את ה־ref, ולכן משתמשים בה רק כאשר הכוונה היא באמת לנטוש את קו הפיתוח ולאחר שבדקנו לאן הוא מצביע. מחיקת `ref` אינה מוחקת מיד את אובייקטי הקומיט, אך אם לא נשארה אליהם דרך גישה הם עלולים להימחק מאוחר יותר בתחזוקת המאגר.

אנחנו לא נמחק את `feature/pokemon-search`: בפרק הבא נלמד כיצד לשלב אותו חזרה ב־`main` באמצעות `merge`. בסוף הפרק `main` שוב פעיל, ה־`Index` ועץ העבודה נקיים, וענפי החיפוש וההצלה נשמרו.

## 8.8 סיכום

1. `branch` הוא `ref` נע שמצביע אל `commit`; הוא אינו עותק של תיקיית הפרויקט.
2. במצב הרגיל `HEAD` מצביע אל הענף הפעיל, ו־`commit` חדש מקדם את אותו ענף.
3. `git switch -c` יוצר ענף ועובר אליו, ו־`git switch` עובר בין ענפים קיימים תוך התאמת ה־`Index` ועץ העבודה.
4. Git מאפשר מעבר עם שינויים פתוחים רק כאשר הוא יכול לשמור אותם בלי לדרוס תוכן מקומי.
5. `git checkout` עדיין נפוצה ומסוגלת לעבור בין ענפים, אך `git switch` מבטאת את הכוונה הזאת בצורה ממוקדת יותר.
6. ב־`Detached HEAD`, `HEAD` מצביע ישירות אל `commit`; אפשר לבדוק היסטוריה ואף ליצור עבודה, ולשמור אותה באמצעות ענף חדש.
7. `git branch -m` משנה שם לענף, ו־`git branch -d` מוחקת `ref` רק לאחר בדיקת נגישות שמגינה על עבודה שטרם שולבה.
