---
title: "Dependency Injection ו־Mockito"
group: "טסטים"
topic: 3
description: "Total Control, הזרקת תלויות ו־Mocking עם Mockito."
---

## 5.5 הבעיה השורשית — Total Control

נסתכל על מחלקה `Car` שנראית כך:

```java
public class Car {
    private Engine engine;
    private List<Wheel> wheels;
    private CDPlayer cdPlayer;

    public Car() {
        this.engine = new Engine("V8");
        this.wheels = List.of(new Wheel(18, 32), new Wheel(18, 32),
                              new Wheel(18, 32), new Wheel(18, 32));
        this.cdPlayer = new CDPlayer();
    }
}
```

ה־`Car` בשליטה מוחלטת על כל התלויות שלו. הוא מכיר אותן, מייצר אותן, שולט בהן. וזה בדיוק העניין:

- האובייקט `Car` מאוד תלוי בסוג המנוע הספציפי. רוצים מנוע אחר? צריך לכתוב מחלקת `Car` חדשה.
- אם `CDPlayer` מחזיק קובץ MP3 שאמור להיות אחד לכולם, כל `Car` ייצר מופע משלו.
- אם רוצים לכתוב Unit Test ל־`Car`, ובתוך הבדיקה `Car` בעצמו ייצר `Engine` ו־`Wheel` אמיתיים — אי אפשר להחדיר מוקים במקומם. תקלה ב־`Wheel` תפיל את הטסט של `Car`.

הפתרון הוא לא לתת ל־`Car` ליצור את התלויות שלו, אלא לתת לו אותן מבחוץ:

```java
public class Car {
    private Engine engine;
    private List<Wheel> wheels;

    public Car(Engine engine, List<Wheel> wheels) {
        this.engine = engine;
        this.wheels = wheels;
    }
}

public class CarFactory {
    public static Car createCar() {
        Engine engine = new Engine("V8");
        List<Wheel> wheels = List.of(
            new Wheel(18, 32), new Wheel(18, 32),
            new Wheel(18, 32), new Wheel(18, 32)
        );
        return new Car(engine, wheels);
    }
}
```

עכשיו `Car` עצמו לא יודע, וגם לא אכפת לו, מה סוג המנוע — הוא מקבל אותו מבחוץ. בטסטים, אפשר להזריק מוקים.

---

נחזור לקוד אפליקטיבי יותר. נניח שיש לנו שירות שצריך להחזיר משתמש לפי ID:

```java
public class UserService {
    private UserRepository userRepository;

    public UserService() {
        this.userRepository = new DatabaseUserRepository();
    }

    public User getUser(int id) {
        return userRepository.findById(id);
    }
}
```

הקוד הזה סובל בדיוק מאותה בעיה כמו ה־`Car` המקורי. ניסיון לבדוק אותו ישר חוטף את זה בפנים:

```java
class UserServiceTest {

    @Test
    void testGetUser() {
        UserService service = new UserService();
        User user = service.getUser(1);
        assertEquals("John", user.getName());
    }
}
```

```
[ERROR] Tests run: 1, Failures: 0, Errors: 1, Skipped: 0
[ERROR] ERROR in testGetUser
[ERROR] java.sql.SQLException: Cannot get a connection, pool error Timeout waiting for idle object
[ERROR] at com.mysql.jdbc.SQLError.createSQLException(SQLError.java:1073)
[ERROR] Database connection failed!
```

הטסט לא בודק את הקוד שלנו — הוא נופל על חיבור לבסיס נתונים. הוא איטי, הוא בלתי אמין, הוא תלוי בנתונים שיש או אין בDB, ואי אפשר להריץ אותו בלי DB מותקן.

מחילים את אותה תרופה כמו על ה־`Car`. מגדירים ממשק, ומזריקים אותו:

```java
public interface UserRepository {
    User findById(int id);
}

public class UserService {
    private UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User getUser(int id) {
        return userRepository.findById(id);
    }
}
```

ובטסט, מזריקים מימוש מזויף של הממשק:

```java
class UserServiceTest {

    @Test
    void testGetUser() {
        UserRepository mockRepository = new UserRepository() {
            @Override
            public User findById(int id) {
                return new User(id, "John");
            }
        };

        UserService service = new UserService(mockRepository);

        User user = service.getUser(1);
        assertEquals("John", user.getName());
    }
}
```

הריצה הפעם נראית אחרת לגמרי:

```
[INFO] Running UserServiceTest
[INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.015 s
[INFO]
[INFO] ✓ UserServiceTest.testGetUser PASSED
[INFO] BUILD SUCCESS
```

מהיר, אמין, מבודד.

---

## 5.6 עוברים ל־Mockito

לכתוב מוק ביד עם `new UserRepository() { ... }` עובד, אבל לא סקלאבילי. כאן נכנס Mockito. נסתכל איך זה נראה על המכונית. נוסיף לה מתודה שמחשבת משקל מקסימלי מותר לפי קבוע `weightFactor` שמוזרק מבחוץ:

```java
public class Car {
    private Engine engine;
    private List<Wheel> wheels;
    private double weightFactor;

    public Car(Engine engine, List<Wheel> wheels, double weightFactor) {
        this.engine = engine;
        this.wheels = wheels;
        this.weightFactor = weightFactor;
    }

    public double getMaximumAllowedWeight() {
        Wheel firstWheel = wheels.get(0);
        return firstWheel.getStabilityFactor() * weightFactor;
    }
}
```

הטסט עם Mockito:

```java
import static org.mockito.Mockito.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

public class CarTest {

    @Test
    public void testGetMaximumAllowedWeight() {
        // יצירת מוקים לכל תלות
        Wheel wheelMock = mock(Wheel.class);
        Engine engineMock = mock(Engine.class);

        // כיוונון: כשמישהו יקרא ל־getStabilityFactor, נחזיר 7
        when(wheelMock.getStabilityFactor()).thenReturn(7);

        // יצירת המופע הנבדק והזרקת המוקים
        List<Wheel> wheels = List.of(wheelMock, wheelMock, wheelMock, wheelMock);
        Car car = new Car(engineMock, wheels);

        // הרצה
        double result = car.getMaximumAllowedWeight();

        // וידוא תוצאות: stabilityFactor (7) * 1.5 = 10.5
        assertEquals(10.5, result, 0.001);

        // וידוא שקראו ל־getStabilityFactor פעם אחת בדיוק
        verify(wheelMock, times(1)).getStabilityFactor();
    }
}
```

עכשיו, אם מהנדס הגלגלים הולך ומשנה את חישוב `getStabilityFactor` ב־`Wheel` — הטסט של `Car` ממשיך לעבור. כי `Car` לא יודע כלום על ה־`Wheel`האמיתי — הוא עובד עם המוק שבשליטתי.

וידוא שלא קראו למוק הוא גם טסט תקף. אם הקוד אמור **לא** לפנות לרכיב מסוים בתרחיש מסוים, אפשר לוודא עם `verify(mock, never()).someMethod()` שאכן לא קראו לו.

ועוד נקודה לגבי הזרקה של הקבוע `weightFactor`: בטסט אני מזריק `weightFactor = 1.5`. לא אכפת לי שמחר יחליטו לשנות את הקבוע ל־8 בפרודקשן — הטסט שלי יישאר תקין, כי הוא מגדיר את הקבוע בעצמו:

```java
@Test
public void testGetMaximumAllowedWeight_withKnownFactor() {
    Wheel wheelMock = mock(Wheel.class);
    Engine engineMock = mock(Engine.class);

    when(wheelMock.getStabilityFactor()).thenReturn(7.0);

    double weightFactor = 1.5;
    Car car = new Car(engineMock, List.of(wheelMock), weightFactor);

    // 7.0 * 1.5 = 10.5
    assertEquals(10.5, car.getMaximumAllowedWeight(), 0.001);
}
```

---

## 5.7 כמה תלויות יחד

הצעד האחרון בדוגמה לוקח את העיקרון של DI עד הסוף — מחלקה עם כמה תלויות שכל אחת מהן מוזרקת בנפרד:

```java
public interface UserRepository {
    User findById(int id);
}

public interface EmailService {
    void sendEmail(String to, String subject, String body);
}

public class UserNotificationService {
    private UserRepository userRepository;
    private EmailService emailService;

    public UserNotificationService(UserRepository userRepository,
                                   EmailService emailService) {
        this.userRepository = userRepository;
        this.emailService = emailService;
    }

    public void notifyUser(int userId, String message) {
        User user = userRepository.findById(userId);
        String emailSubject = "Notification for " + user.getName();
        emailService.sendEmail(user.getEmail(), emailSubject, message);
    }
}
```

הטסט עכשיו מזריק שני מוקים. כאן גם נכנס לתמונה `@BeforeEach` — מתודה שרצה לפני כל טסט ומסדרת את הסביבה:

```java
class UserNotificationServiceTest {

    private UserRepository mockUserRepository;
    private EmailService mockEmailService;
    private UserNotificationService service;

    @BeforeEach
    void setup() {
        mockUserRepository = new UserRepository() {
            @Override
            public User findById(int id) {
                return new User(id, "John", "john@example.com");
            }
        };

        mockEmailService = new EmailService() {
            private String lastEmail;
            private String lastSubject;
            private String lastBody;

            @Override
            public void sendEmail(String to, String subject, String body) {
                this.lastEmail = to;
                this.lastSubject = subject;
                this.lastBody = body;
            }

            public String getLastEmail() { return lastEmail; }
            public String getLastSubject() { return lastSubject; }
            public String getLastBody() { return lastBody; }
        };

        service = new UserNotificationService(mockUserRepository, mockEmailService);
    }

    @Test
    void testNotifyUserSendsEmail() {
        service.notifyUser(1, "Hello John!");

        assertEquals("john@example.com",
            ((MockEmailService)mockEmailService).getLastEmail());
        assertEquals("Notification for John",
            ((MockEmailService)mockEmailService).getLastSubject());
        assertEquals("Hello John!",
            ((MockEmailService)mockEmailService).getLastBody());
    }

    @Test
    void testNotifyMultipleUsers() {
        service.notifyUser(1, "Message 1");
        service.notifyUser(1, "Message 2");

        assertEquals(2, mockEmailService.callCount());
    }
}
```

הריצה:

```
[INFO] Running UserNotificationServiceTest
[INFO] Tests run: 2, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.023 s
[INFO]
[INFO] ✓ UserNotificationServiceTest.testNotifyUserSendsEmail PASSED
[INFO] ✓ UserNotificationServiceTest.testNotifyMultipleUsers PASSED
[INFO] BUILD SUCCESS
```

זה המסלול במלואו — ממחשבון של שורה אחת, דרך ענפים וחריגות, דרך גילוי בעיית ה־isolation, אל היפוך השליטה והזרקת תלויות, ועד למוקים עם Mockito במחלקה עם תלויות מרובות.

## ראו גם

- [[testing/27-test-layers#3.2 בדיקת אינטגרציה (Integration Test)|בדיקת אינטגרציה]]: כשרוצים דווקא לבדוק את התלויות יחד.
- [[client-server/24-client-side|ארכיטקטורת צד לקוח]]: קריאות HTTP לשירות אחר: תלות חיצונית קלאסית.
