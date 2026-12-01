---
title: "דוגמה מלאה ב־Java"
group: "טסטים"
topic: 3
description: "טסט ראשון למחשבון, ענפים, באג שנתפס ותלות חיצונית."
---

## 5.1 טסט ראשון

הדוגמה שתעבור איתנו לאורך כל הפרק היא מחשבון פשוט בשם `Calculator`. נתחיל ממימוש מינימלי, נוסיף עליו תכונות אחת־אחת, ובדרך נראה בעצמנו את הבעיות שמובילות לכל קונספט שדיברנו עליו עד עכשיו.

ראשית, מוסיפים את JUnit 5 לקובץ `pom.xml`, יוצרים מחלקה בשם `Calculator`, ולצידה מחלקת טסט `CalculatorTest`. המימוש הראשון פשוט:

```java
public class Calculator {
    public int add(int a, int b) {
        return a + b;
    }
}
```

והטסט המתאים:

```java
class CalculatorTest {

    @Test
    void testAdd() {
        Calculator calc = new Calculator();
        assertEquals(5, calc.add(2, 3));
    }
}
```

זה הצורה הבסיסית ביותר של טסט ב־JUnit: מחלקת טסט, מתודה עם `@Test`, יצירת מופע, קריאה, ו־`assertEquals`.

## 5.2 מוסיפים ענפים

המתודה הבאה שמוסיפים היא חילוק, ועם החילוק נכנס לקוד `if` ראשון:

```java
public class Calculator {
    public int divide(int a, int b) {
        if (b == 0) {
            throw new IllegalArgumentException("Cannot divide by zero");
        }
        return a / b;
    }
}
```

עכשיו יש שני מסלולים אפשריים בקוד, ולכן צריך שני טסטים — אחד לכל מסלול:

```java
class CalculatorTest {

    @Test
    void testDivideSuccess() {
        Calculator calc = new Calculator();
        int result = calc.divide(10, 2);
        assertEquals(5, result, "10 divided by 2 should be 5");
    }

    @Test
    void testDivideByZero() {
        Calculator calc = new Calculator();
        assertThrows(IllegalArgumentException.class,
            () -> calc.divide(10, 0),
            "Should throw IllegalArgumentException when dividing by zero");
    }
}
```

שני הטסטים עוברים:

```
[INFO] Tests run: 2, Failures: 0, Errors: 0, Skipped: 0
[INFO] CalculatorTest.testDivideSuccess ✓ PASSED
[INFO] CalculatorTest.testDivideByZero ✓ PASSED
```

שימו לב לטסט השני — הוא בודק שזורקת חריגה, ולא נכשל בגללה. חריגה צפויה היא הצלחה של הטסט, לא כישלון שלו.

## 5.3 הטסט תופס באג

לדוגמה הבאה מוסיפים פעולת כפל:

```java
public class Calculator {
    public int multiply(int a, int b) {
        return a * b;
    }
}
```

עם טסט קצר:

```java
@Test
void testMultiply() {
    Calculator calc = new Calculator();
    int result = calc.multiply(3, 4);
    assertEquals(12, result, "3 * 4 should be 12");
}
```

עד כאן הכל עובד. עכשיו מגיע השלב שמראה למה כל הסיפור הזה שווה משהו. נניח שמישהו ניגש לקוד ובטעות שובר אותו:

```java
public class Calculator {
    public int multiply(int a, int b) {
        // טעות: שכחנו להחזיר את התוצאה הנכונה
        return a + b;  // ❌ זו טעות!
    }
}
```

מריצים את הטסטים, ומקבלים:

```
[ERROR] Tests run: 1, Failures: 1, Errors: 0, Skipped: 0
[ERROR]
[ERROR] FAILURE in testMultiply
[ERROR] AssertionError: 3 * 4 should be 12
[ERROR] Expected: 12
[ERROR] Actual:   7
[ERROR]
[ERROR] at CalculatorTest.testMultiply(CalculatorTest.java:8)
```

הטסט תפס את הבאג ברגע שהוא נכנס לקוד.

## 5.4 תלות חיצונית נכנסת לתמונה

עד עכשיו המחשבון היה עצמאי לחלוטין. כל המתודות שלו פעלו לבדן ולא הסתמכו על אף קוד אחר. אבל נניח שהסטודנט גילה בעיה בסימן של הכפל כשמכניסים מספרים שליליים, ובמקום לפתור את זה במקום, יצר מחלקה נפרדת בשם `SignHelper` עם מתודה `fixSign`. עכשיו המחשבון קורא לה:

```java
public int times(int x, int y) {
    int result = 0;
    int absY = Math.abs(y);
    for (int i = 0; i < absY; i++) {
        result += x;
    }
    return SignHelper.fixSign("times", x, y, result);
}
```

זה נראה תמים, אבל בעצם פתחנו פה תיבת פנדורה. אם מישהו ישבור את `SignHelper` — הטסט של `Calculator.times` ייפול. אבל הבעיה **לא בקלקולטור**. הקלקולטור עושה את מה שצריך — הוא רק קורא ל־`SignHelper`. לתקן צריך ב־`SignHelper`. זו בעיית ה־isolation: הטסט שאמור לבדוק רכיב X נכשל בגלל רכיב Y.

הדוגמה הזו עם המחשבון היא מקרה קטן. כדי לראות את הבעיה במלוא היקפה, נעבור לדוגמה גדולה יותר.

## ראו גם

- [[testing/30-mockito|Dependency Injection ו־Mockito]]: הפתרון לתלות החיצונית שנכנסה לתמונה.
- [[testing/27-test-layers#3.1 בדיקת יחידה (Unit Test)|בדיקת יחידה]]: מה בודקים ב־Unit Test, ומה לא.
