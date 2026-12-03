---
publish: false
url: git/14-pull-requests
---
# חלק 14: עבודה בצוות עם GitHub ו־Pull Requests

## 14.1 דחפנו ענף — למה העבודה עדיין לא ב־`main`?

בסוף הפרק הקודם פרסמנו את `feature/type-filter`. הענף המקומי נקי, ה־upstream שלו הוא `origin/feature/type-filter`, ושני השמות מצביעים לאותו commit. העבודה כבר נמצאת ב־GitHub — אבל `main` לא השתנה. זה מכוון: `git push` פרסם **ענף עבודה**; הוא לא קיבל עבורנו החלטה לשלב אותו בענף הראשי.

כשעובדים לבד, אפשר לעבור ל־`main` ולבצע `git merge`. בצוות חסר שלב אנושי וארגוני: מישהו צריך להבין מה השינוי פותר, לעבור על הקוד, לראות שהבדיקות עברו ולהחליט אם ומתי הוא נכנס. Git יודע לנהל commits, refs ומיזוגים. GitHub מוסיף מעליהם מקום להצעה, לדיון, לבדיקה ולאכיפת מדיניות.

כך נראית ההפרדה:

```mermaid
flowchart TD
    L["Local Git repository"] -->|"git push"| H["Branch on GitHub"]
    H -->|"Pull Request"| R["Review and checks"]
    R -->|"Approve and merge"| M["main on GitHub"]
    M -->|"git fetch"| L
```

החץ הראשון והחץ האחרון הם פעולות סנכרון של Git. שני השלבים שבאמצע שייכים ל־GitHub: הם מתעדים שיחה ומיישמים את כללי המאגר. זו הסיבה שאין פקודת Git רגילה בשם `git pull-request`.

## 14.2 הצעה עם שני קצוות: `head` ו־`base`

במילים פשוטות, Pull Request הוא הצעה שאומרת: **קחו את השינויים מן הענף הזה והכניסו אותם לענף ההוא**. השם ההיסטורי מעט מבלבל — לא מדובר ב־`git pull` שאנחנו מריצים בטרמינל. *Pull Request הוא אובייקט שיתוף פעולה של פלטפורמת האירוח, המקשר בין ענף מקור לענף יעד ומרכז סביב ההבדל ביניהם דיון, בדיקות והחלטת מיזוג.*

לשני הקצוות יש שמות קבועים ב־GitHub:

- **`head`**, שמופיע בממשק גם כ־`compare`, הוא הענף שמכיל את השינוי המוצע. אצלנו זה `feature/type-filter`.
- **`base`** הוא הענף שאליו מבקשים להכניס את השינוי. אצלנו זה `main`.

כיוון החץ חשוב. החלפה מקרית בין `base` ל־`head` תציע את הכיוון ההפוך ותציג diff אחר לגמרי.

```mermaid
flowchart TD
    H["head: feature/type-filter"] -->|"Proposed change"| B["base: main"]
    A["Author"] --> H
    V["Reviewer"] -->|"Comments and approval"| H
    K["Automated checks"] -->|"Status"| B
```

ה־Pull Request אינו מעתיק פעם אחת את הקבצים ושוכח את הענף. הוא ממשיך לעקוב אחר ה־`head`. כל commit נוסף שנדחף לאותו ענף מעדכן את אותה הצעה, את רשימת ה־commits ואת ה־diff. לא פותחים Pull Request חדש לכל תיקון שהגיע בעקבות review.

גם המונח **Maintainer** מתאר תפקיד בצוות, לא אובייקט של Git. ה־Maintainer עשוי לבקש review, לנהל את הדיון או למזג, אבל הפעולות שיוכל לבצע בפועל תלויות בהרשאות GitHub ובכללי המאגר. כדי למזג Pull Request נדרשת הרשאת כתיבה מתאימה, ולעיתים גם בעל הרשאה גבוהה אינו רשאי לעקוף את הכללים.

## 14.3 תרגול מעשי — פותחים Pull Request

לפני שפותחים את ההצעה, בודקים בדיוק מה אנחנו עומדים להציע. אנחנו מתחילים מן המצב שהשארנו בפרק 13: `feature/type-filter` פעיל, נקי ומסונכרן עם הענף המרוחק שלו.

```bash
git status --short --branch
# output: ## feature/type-filter...origin/feature/type-filter

git log --oneline origin/main..HEAD
# output: 8ad21f4 Merge remote type filter updates
# output: 19f7c63 Polish empty type filter state
# output: 5b0e2d1 Document type filter behavior
# output: 73c8a90 Add Pokemon type filter
```

הפקודה הראשונה מאשרת שאין שינוי מקומי שלא נכנס להצעה. הפקודה השנייה מציגה את ה־commits שנגישים מ־`HEAD` ואינם נגישים מ־`origin/main`. המזהים כאן, כמו בכל הדוגמאות בספר, מקוצרים ולהמחשה בלבד.

כעת בודקים גם את השינוי המצטבר. שלוש הנקודות מוכרות לנו מפרק 4: הן גורמות ל־`git diff` להשוות בין ה־merge base לבין הצד הימני, כלומר להציג את מה שהענף שלנו מציע יחסית לנקודת הפיצול שלו מ־`origin/main`.

```bash
git diff --stat origin/main...HEAD
# output: README.md   |  6 ++++++
# output: search.html | 34 +++++++++++++++++++++++++++++++---
# output: 2 files changed, 37 insertions(+), 3 deletions(-)

git push
# output: Everything up-to-date
```

אנחנו צופים מראש ש־`git push` לא ישלח דבר, מפני שהענף כבר מסונכרן. הפלט מאשר ש־GitHub רואה את קצה הענף שאותו בדקנו.

עכשיו עוברים לעמוד המאגר ב־GitHub ופותחים Pull Request. מיקום הכפתורים עשוי להשתנות, אבל ההחלטות אינן משתנות: בוחרים `base: main`, בוחרים `compare: feature/type-filter`, בודקים שוב את ה־commits ואת `Files changed`, ומוסיפים כותרת ותיאור. תיאור שימושי עונה בקצרה על שלוש שאלות: מה הבעיה, מה השתנה, ואיך בדקנו.

```markdown
Add Pokémon filtering by `type`

Problem: a long result list makes it hard to find Pokémon of a specific type.

Change: add a `type` filter and an empty state when there are no matches.

Testing: selection, filter reset, keyboard navigation, and the no-results state were tested.
```

אם העבודה עדיין אינה מוכנה להחלטה, אפשר לפתוח `Draft Pull Request` כאשר האפשרות זמינה. ה־Draft מאפשר לקבל משוב מוקדם בלי להציג את ההצעה כמוכנה למיזוג. כשהעבודה בשלה, מסמנים אותה כ־`Ready for review` ומבקשים review מאדם או מצוות מתאים.

מבחינת גרף Git, פתיחת ההצעה עדיין לא יוצרת commit ולא מזיזה branch. היא רק מוסיפה ב־GitHub מעטפת סביב שני הקצוות הקיימים:

```mermaid
gitGraph
    commit id: "Base on main"
    branch feature
    checkout feature
    commit id: "Add type filter"
    commit id: "Improve empty state"
    commit id: "Update documentation"
```

הגרף נשאר כפי שהיה רגע לפני הלחיצה. השינוי בהיסטוריה יתרחש רק אם נוסיף commits לענף או אם ההצעה תמוזג.

## 14.4 Review, בדיקות וכללי הגנה

Pull Request טוב אינו טקס אישור. הוא חלון שמאפשר לצוות לבדוק את **הכוונה**, את **המימוש** ואת **הראיות** שהשינוי עובד. Reviewer יכול לעבור על `Files changed`, להשאיר הערה על שורה, להציע תיקון מדויק ולבסוף לשלוח אחת משלוש תוצאות review:

- `Comment` מוסיף משוב בלי לקבוע אם ההצעה מוכנה.
- `Approve` מסמן שהשינוי מקובל על ה־Reviewer.
- `Request changes` מציין שנדרש תיקון לפני אישור.

חשוב לדייק: `Request changes` אינו חסם טכני בכל מאגר. בלי מדיניות מתאימה הוא עשוי להיות מידע בלבד. הוא חוסם מיזוג כאשר `ruleset` או כלל `branch protection` דורשים Pull Request ו־reviews מתאימים. לכן לא מסתפקים בצבע הכפתור; מבינים אילו כללים הוגדרו למאגר.

בדיקות אוטומטיות מופיעות כ־`status checks`. מערכת CI יכולה לבנות את הפרויקט, להריץ בדיקות או לבצע סריקות, ואז לדווח ל־GitHub הצלחה או כישלון. אם הכללים דורשים check מסוים, הוא חייב לעבור לפני המיזוג. Check ירוק אינו מחליף review אנושי, ו־Approve אינו מחליף בדיקות: הם עונים על שאלות שונות.

תרשים הזרימה הבא מציג מדיניות נפוצה, אך כל מאגר יכול לבחור שערים אחרים:

```mermaid
flowchart TD
    P["Open Pull Request"] --> D{"Ready for review?"}
    D -->|"No"| W["Draft and revisions"]
    W --> D
    D -->|"Yes"| C{"Did the checks pass?"}
    C -->|"No"| F["Fix and push"]
    F --> C
    C -->|"Yes"| R{"Was the review approved?"}
    R -->|"Changes requested"| F
    R -->|"Yes"| Q{"Are review threads resolved?"}
    Q -->|"No"| W
    Q -->|"Yes"| M["Ready to merge"]
```

`Protected branch` או `ruleset` יכולים, בין השאר, לדרוש Pull Request, מספר אישורים, checks מצליחים, פתרון שיחות review, היסטוריה ליניארית או שימוש ב־merge queue. אלה כללי GitHub על עדכון ref בשרת. הם אינם משנים את המשמעות של `git commit` או `git merge` במחשב המקומי; הם קובעים אילו עדכונים השרת יסכים לקבל ל־`main`.

## 14.5 מתקנים את אותה הצעה ומסנכרנים עם `main`

נניח שב־review התברר שתווית המסנן אינה ברורה לקורא מסך. מתקנים את `search.html`, מריצים את הבדיקות ורושמים commit קוהרנטי. אנחנו מצפים שה־`push` יעדכן את ה־`head` הקיים, ולכן אותו Pull Request יתרענן אוטומטית.

```bash
npm test
# output: Tests: 18 passed, 18 total

git add search.html
git commit -m "Clarify type filter label"
# output: [feature/type-filter c92e6a1] Clarify type filter label
# output: 1 file changed, 2 insertions(+), 1 deletion(-)

git push
# output: 8ad21f4..c92e6a1  feature/type-filter -> feature/type-filter
```

אחרי ה־push בודקים שההערה טופלה, שה־checks רצו על ה־commit החדש ושאין שיחה שנותרה פתוחה. כללים מסוימים מבטלים אישור ישן לאחר push שמשנה קוד, ולכן ייתכן שיהיה צורך לבקש review מחדש. זו מדיניות מועילה: האישור צריך להתייחס לגרסה שבאמת תמוזג.

בינתיים מפתח אחר מיזג אל `main` את הקומיט `Improve mobile navigation`, ולכן ההצעה מסומנת כ־`behind`. מצב כזה אינו תמיד שגיאה; הדרישה להתעדכן לפני מיזוג תלויה במדיניות המאגר. כאשר צריך לעדכן, GitHub עשוי להציע `Update branch` באמצעות merge או rebase. בפרק הזה נבחר במסלול שכבר מוכר לנו — merge — ונשאיר את rebase לפרק הבא.

אם מעדיפים לבצע את העדכון מקומית, קודם מורידים את מצב השרת ורק אז משלבים את `origin/main` בענף העבודה:

```bash
git fetch origin
# output: e70c614..41a73b9  main -> origin/main

git switch feature/type-filter
# output: Already on 'feature/type-filter'

git merge origin/main
# output: Merge made by the 'ort' strategy.

npm test
# output: Tests: 18 passed, 18 total

git push
# output: c92e6a1..f31b0d8  feature/type-filter -> feature/type-filter
```

אם המיזוג נעצר בקונפליקט, חוזרים לכלים של פרק 10: בוחרים תוכן סופי, מסמנים פתרון, בודקים, משלימים את המיזוג ודוחפים לאותו ענף. אין צורך לפתוח הצעה חדשה.

```bash
git status
# output: Unmerged paths:
# output:   both modified: search.html

# After editing and testing:
git add search.html
git merge --continue
# output: [feature/type-filter f31b0d8] Merge remote-tracking branch 'origin/main'

npm test
# output: Tests: 18 passed, 18 total

git push
# output: c92e6a1..f31b0d8  feature/type-filter -> feature/type-filter
```

קונפליקט פשוט של שורות מתחרות עשוי להיפתר גם בעורך הקונפליקטים של GitHub. הפעולה הזאת יוצרת commit שממזג את כל ה־`base` אל ה־`head`. בקונפליקט מורכב — למשל שינוי מול מחיקה — עובדים בדרך כלל בעותק המקומי, שבו אפשר להריץ את מלוא הבדיקות לפני ה־push.

## 14.6 שלוש דרכים למזג את אותה הצעה

כאשר כל השערים ירוקים, GitHub עשוי להציע עד שלוש שיטות מיזוג. מנהלי המאגר קובעים אילו שיטות מותרות, ולכן לא בכל Pull Request תראו את כולן. הבחירה אינה קוסמטית: היא קובעת איזה גרף commits יישמר ב־`base`.

### `Create a merge commit`

שיטה זו שומרת את כל ה־commits של ענף העבודה ומוסיפה commit בעל שני הורים. במיזוג Pull Request רגיל GitHub משתמש בהתנהגות שקולה ל־`--no-ff`, ולכן נשארת נקודת מיזוג מפורשת גם אם Fast-Forward היה אפשרי.

```mermaid
gitGraph
    commit id: "M0"
    branch feature
    checkout feature
    commit id: "F1"
    commit id: "F2"
    checkout main
    merge feature id: "Merge PR"
```

היתרון הוא שימור הסיפור המלא של הענף וקיבוץ ברור של ההצעה. המחיר הוא גרף מסועף יותר, ובענף עמוס יכולים להישמר גם commits קטנים שנוצרו רק במהלך ה־review.

### `Squash and merge`

שיטה זו לוקחת את השינוי המצטבר של ה־Pull Request ויוצרת ממנו commit יחיד חדש על `base`. ה־commits המקוריים אינם הופכים ל־commits נפרדים בהיסטוריה של `main`.

```mermaid
gitGraph
    commit id: "M0"
    branch feature
    checkout feature
    commit id: "F1"
    commit id: "F2"
    checkout main
    commit id: "Squash PR"
```

היתרון הוא היסטוריה ראשית קצרה שבה כל Pull Request מיוצג כיחידה אחת. המחיר הוא אובדן הגבולות בין `F1` ל־`F2` בענף הראשי. אחרי squash כדאי להתחיל עבודה חדשה מענף חדש המבוסס על `main`, ולא למחזר branch ארוך־חיים שכבר מוזג כך.

### `Rebase and merge`

שיטה זו מוסיפה את ה־commits של ה־`head` בזה אחר זה על קצה ה־`base`, בלי merge commit. GitHub יוצר עבורם מזהים חדשים ומעדכן את פרטי ה־committer, ולכן `F1'` ו־`F2'` אינם אותם אובייקטים כמו `F1` ו־`F2`.

```mermaid
gitGraph
    commit id: "M0"
    branch feature
    checkout feature
    commit id: "F1"
    commit id: "F2"
    checkout main
    commit id: "F1'"
    commit id: "F2'"
```

היתרון הוא היסטוריה ליניארית ששומרת commits נפרדים. המחיר הוא שכתוב זהויות הקומיטים והיעדר נקודת מיזוג שמקבצת את ההצעה. בפרק 15 נלמד מהו rebase מקומי, מתי הוא שימושי ומדוע נזהרים במיוחד בהיסטוריה שכבר שותפה.

אין שיטה אחת שנכונה לכל צוות. בוחרים לפי השאלה מה רוצים לשמר: את מבנה הענף, יחידת שינוי אחת, או קו ליניארי של commits. בתרגול שלנו נבחר `Create a merge commit`, כדי לשמר את הקומיטים שיצרנו בפרק 13 ואת נקודת ה־Pull Request בגרף.

## 14.7 כשאין הרשאת כתיבה: עבודה עם `fork`

במאגר צוותי בדרך כלל דוחפים ענף לאותו repository. בפרויקט קוד פתוח, או בכל מצב שבו אין לנו הרשאת כתיבה למאגר המקורי, אי אפשר לפרסם שם `feature/type-filter`. GitHub מאפשר ליצור **fork** — repository נפרד בחשבון שלנו, המקושר למאגר המקורי.

בזרימה הנפוצה `origin` מצביע ל־fork שלנו, ו־remote נוסף בשם `upstream` מצביע למאגר המקורי. אלה שמות מוסכמים בלבד; כמו שלמדנו בפרק 13, Git אינו מעניק להם כוחות מיוחדים.

```mermaid
flowchart TD
    L["Local clone"] -->|"push to origin"| F["Our fork"]
    U["Upstream repository"] -->|"fetch from upstream"| L
    F -->|"Pull Request"| U
```

לאחר ששכפלנו את ה־fork, מוסיפים את המאגר המקורי ובודקים את המיפוי:

```bash
git remote add upstream https://github.com/example-org/pokemon-app.git
# output: No output when the addition succeeds

git remote -v
# output: origin    https://github.com/YOUR-USERNAME/pokemon-app.git (fetch)
# output: origin    https://github.com/YOUR-USERNAME/pokemon-app.git (push)
# output: upstream  https://github.com/example-org/pokemon-app.git (fetch)
# output: upstream  https://github.com/example-org/pokemon-app.git (push)
```

כדי לסנכרן `main` נקי ב־fork עם המאגר המקורי, מורידים מן `upstream`, מבצעים Fast-Forward בלבד ודוחפים את התוצאה ל־`origin`:

```bash
git fetch upstream
# output: * [new branch]      main -> upstream/main

git switch main
# output: Switched to branch 'main'

git merge --ff-only upstream/main
# output: Updating e70c614..41a73b9
# output: Fast-forward

git push origin main
# output: e70c614..41a73b9  main -> main
```

אנחנו צופים שה־`--ff-only` יצליח רק אם שמרנו את `main` המקומי בלי commits ייחודיים. אם הוא נכשל, לא מפעילים force מתוך הרגל; עוצרים ובודקים מדוע הקווים התפצלו ומהי מדיניות הפרויקט.

אחרי הסנכרון יוצרים branch חדש מן `main`, דוחפים אותו אל `origin`, וב־GitHub פותחים Pull Request שבו ה־`head` הוא `YOUR-USERNAME:feature/type-filter` וה־`base` הוא `example-org:main`. אותו רעיון של שני קצוות נשמר; הפעם הם נמצאים בשני repositories שונים.

> [!note] הרשאת Maintainer ב־Pull Request מ־fork
> ב־fork אישי אפשר לאפשר ל־Maintainers של המאגר המקורי לערוך את ענף ההצעה. אם ה־fork מכיל workflows של GitHub Actions, הממשק עשוי להזהיר שהרשאה כזאת כוללת גם גישה לעריכת workflows ולסודות הזמינים להם. קוראים את האזהרה ובוחרים לפי רמת האמון והצורך; לא מסמנים אוטומטית.

אפשר לסנכרן fork גם באמצעות `Sync fork` באתר. כאשר העדכון יוצר קונפליקט, GitHub עשוי להציע Pull Request ייעודי לפתרון במקום לעדכן ישירות. גם כאן הכפתור הוא ממשק לפעולות על branches; ה־commits וה־refs שמתחתיו נשארים אותם מושגים של Git.

## 14.8 משלימים את המיזוג ומנקים את הענף

נחזור ל־Pull Request של `feature/type-filter` באותו repository. ה־review אושר, ה־checks עברו וכל השיחות הנדרשות נפתרו. אנחנו בוחרים `Create a merge commit` ומאשרים את המיזוג ב־GitHub. באותו רגע `main` בשרת מתקדם; `main` המקומי שלנו עדיין לא יודע על כך.

קודם מעדכנים את המידע המקומי, ואז מקדמים את `main` המקומי בדיוק אל `origin/main`. אנחנו מצפים ל־Fast-Forward, מפני שמאז פרק 13 לא יצרנו commits מקומיים על `main`.

```bash
git switch main
# output: Switched to branch 'main'

git fetch origin
# output: e70c614..d84f210  main -> origin/main

git merge --ff-only origin/main
# output: Updating e70c614..d84f210
# output: Fast-forward

git log -1 --pretty=format:'%h %s%nparents: %P' main
# output: d84f210 Merge pull request #42 from example-org/feature/type-filter
# output: parents: 41a73b9 f31b0d8
```

שימו לב להפרדה: כפתור המיזוג שינה את `main` ב־GitHub; `git fetch` עדכן את `origin/main` המקומי; ו־`git merge --ff-only origin/main` הזיז את `main` המקומי. שלוש פעולות, שלוש שכבות שונות.

ענף העבודה סיים את תפקידו. לפני מחיקה נבדוק במפורש שקצהו כבר נגיש מ־`main`. `git merge-base --is-ancestor` אינו מדפיס דבר בהצלחה; קוד יציאה `0` הוא התשובה החיובית.

```bash
git merge-base --is-ancestor feature/type-filter main
# output: No output; the exit code is 0

git branch -d feature/type-filter
# output: Deleted branch feature/type-filter (was f31b0d8).

git push origin --delete feature/type-filter
# output: - [deleted]         feature/type-filter

git status --short --branch
# output: ## main...origin/main
```

בענף שיש לו upstream, בדיקת הבטיחות של `git branch -d` עשויה להתייחס ל־upstream ולא ל־`HEAD`; לכן בדקנו בנפרד שהשינוי אכן נמצא ב־`main`. שתי המחיקות מסירות שמות של branches, לא את ה־commits שמוזגו. אם GitHub כבר מחק את הענף אוטומטית לאחר המיזוג, אין צורך לשלוח `--delete`; אפשר לעדכן remote-tracking refs ישנים באמצעות `git fetch --prune`.

בסוף התרגול `main` פעיל ונקי, `main` ו־`origin/main` מסונכרנים ב־merge commit של Pull Request מספר 42, ו־`feature/type-filter` אינו קיים עוד מקומית או ב־`origin`. השינוי נשאר כחלק מההיסטוריה הראשית.

## 14.9 סיכום

1. `git push` מפרסם branch, אבל אינו ממזג אותו אוטומטית ל־`main`. Pull Request מוסיף ב־GitHub הצעה, דיון, בדיקות והחלטת מיזוג.
2. ה־`head` או `compare` הוא מקור השינוי; ה־`base` הוא היעד. כל push נוסף לאותו `head` מעדכן את אותו Pull Request.
3. Review יכול להיות `Comment`, `Approve` או `Request changes`. מידת האכיפה נקבעת באמצעות הרשאות, `branch protection` ו־`rulesets`, לא באמצעות Git המקומי.
4. `status checks` מספקים ראיות אוטומטיות, בעוד review אנושי בוחן כוונה, תכנון וסיכונים. צוות אחראי משתמש בשניהם לפי הצורך.
5. כאשר `main` מתקדם, אפשר לעדכן את ענף ההצעה. קונפליקט פשוט עשוי להיפתר ב־GitHub, וקונפליקט מורכב נפתר מקומית ונשלח לאותו branch.
6. `Create a merge commit`, `Squash and merge` ו־`Rebase and merge` יוצרים היסטוריות שונות. בוחרים לפי מדיניות הצוות והמידע שרוצים לשמר.
7. כשאין הרשאת כתיבה משתמשים ב־fork: `origin` מצביע בדרך כלל לעותק האישי, `upstream` למאגר המקורי, וה־Pull Request מחבר בין שניהם.
8. אחרי מיזוג ב־GitHub צריך לעדכן את העותק המקומי. רק לאחר ש־`main` המקומי מכיל את השינוי מוחקים בבטחה את ענף העבודה המקומי והמרוחק.
