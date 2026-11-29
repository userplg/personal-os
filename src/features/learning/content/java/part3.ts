import type { Topic } from '../../domain';

/* Java track, lessons 21–30. Ids are permanent: progress is stored against them. */

export const JAVA_PART_3: Topic[] = [
  {
    id: 'java-var',
    title: 'Local variable type inference (var)',
    summary: 'What var infers, and where it is allowed',
    body: `\`var\` lets the compiler infer a local variable's type from its initialiser. The variable is still statically typed: \`var\` isn't dynamic typing.

\`\`\`java
var users = new HashMap<String, List<User>>();   // HashMap<String, List<User>>
for (var entry : users.entrySet()) { ... }
try (var in = Files.newBufferedReader(path)) { ... }
\`\`\`

- Allowed for local variables with an initialiser, loop variables, and lambda parameters (Java 11; handy for annotations like \`(@NonNull var x) -> ...\`). Not for fields, method parameters or return types.
- \`var x;\`, \`var x = null;\`, \`var a = {1, 2};\` and \`var f = () -> 1;\` don't compile: there's nothing to infer from.
- The inferred type is the **concrete** type: \`var list = new ArrayList<String>();\` is an \`ArrayList<String>\`, not a \`List<String>\`.
- Watch the diamond: \`var list = new ArrayList<>();\` infers \`ArrayList<Object>\`.
- Literals keep their own type: \`var n = 1;\` is an \`int\`, \`var big = 1L;\` a \`long\`.
- Use it when the type is obvious from the right-hand side; write the type out when it carries meaning.
- \`var\` is a reserved type name, not a keyword, so old code using \`var\` as a variable name still compiles.`,
    questions: [
      {
        id: 'java-var-1',
        type: 'mcq',
        prompt: 'What is the type of list in var list = new ArrayList<>();?',
        options: ['ArrayList<Object>', 'List<Object>', 'ArrayList<?>', "It doesn't compile"],
        answer: 0,
        explanation:
          'With nothing to go on, the diamond infers Object, and var takes the concrete class. Write new ArrayList<String>() instead.',
      },
      {
        id: 'java-var-2',
        type: 'mcq',
        prompt: 'Which line compiles?',
        options: ['var nums = new int[] {1, 2};', 'var x;', 'var f = () -> 42;', 'var y = null;'],
        answer: 0,
        explanation:
          'An array creation expression has a type. A lambda needs a target type, and null or no initialiser gives nothing to infer.',
      },
      {
        id: 'java-var-3',
        type: 'mcq',
        prompt: 'Where can var be used?',
        options: [
          'An enhanced for-loop variable',
          'A field declaration',
          'A method return type',
          'A method parameter',
        ],
        answer: 0,
        explanation:
          'var is limited to local variables (including loop and try-with-resources variables) and lambda parameters.',
      },
    ],
  },
  {
    id: 'java-enums',
    title: 'Enums beyond constants',
    summary: 'Fields, behaviour, EnumMap and the ordinal trap',
    body: `Each enum constant is a single instance created when the class is initialised. Enums can have fields, constructors, methods, and per-constant behaviour.

\`\`\`java
enum Op {
    ADD("+") { int apply(int a, int b) { return a + b; } },
    MUL("*") { int apply(int a, int b) { return a * b; } };

    final String symbol;
    Op(String symbol) { this.symbol = symbol; }
    abstract int apply(int a, int b);
}

Op.valueOf("ADD").apply(2, 3);   // 5
\`\`\`

- Compare enums with \`==\`: it's safe and never throws on null, unlike calling \`equals\` on a null reference.
- \`EnumMap\` and \`EnumSet\` are backed by arrays and bit vectors: much faster and smaller than \`HashMap\`/\`HashSet\` with enum keys.
- \`valueOf\` is case-sensitive and throws \`IllegalArgumentException\` for an unknown name.
- Don't store \`ordinal()\`: adding or reordering constants changes it. Store \`name()\` or a dedicated field.
- A single-element enum is the simplest thread-safe singleton, and it's safe against reflection and serialization tricks.
- A switch expression over an enum needs no \`default\` when every constant has a case.`,
    questions: [
      {
        id: 'java-enums-1',
        type: 'mcq',
        prompt: 'Which collection is best for a set of DayOfWeek values?',
        options: [
          'EnumSet<DayOfWeek>',
          'HashSet<DayOfWeek>',
          'TreeSet<DayOfWeek>',
          'ArrayList<DayOfWeek>',
        ],
        answer: 0,
        explanation:
          'EnumSet stores the set as bits indexed by ordinal: compact, fast, and it iterates in declaration order.',
      },
      {
        id: 'java-enums-2',
        type: 'predict_output',
        prompt: 'What happens?',
        code: `enum Size { S, M, L }

System.out.println(Size.valueOf("m"));`,
        options: ['IllegalArgumentException', 'Prints M', 'Prints null', 'Compile error'],
        answer: 0,
        explanation: 'valueOf needs the exact constant name, case included.',
      },
      {
        id: 'java-enums-3',
        type: 'mcq',
        prompt: 'Why is saving ordinal() to a database risky?',
        options: [
          'Adding or reordering constants changes the numbers',
          'Ordinals change on every JVM run',
          'ordinal() is slow',
          'Ordinals can be negative',
        ],
        answer: 0,
        explanation:
          'Ordinals follow declaration order, so inserting a constant in the middle silently remaps stored data.',
      },
    ],
  },
  {
    id: 'java-switch-expressions',
    title: 'Switch expressions',
    summary: 'Arrow labels, yield and exhaustiveness',
    body: `Since Java 14, \`switch\` can be an expression that produces a value. Arrow labels don't fall through, and the compiler checks the switch is exhaustive.

\`\`\`java
int days = switch (month) {
    case FEBRUARY -> leap ? 29 : 28;
    case APRIL, JUNE, SEPTEMBER, NOVEMBER -> 30;
    default -> 31;
};

String label = switch (code) {
    case 200 -> "OK";
    case 404 -> "Not found";
    default -> {
        log.warn("unexpected {}", code);
        yield "Error " + code;    // yield gives a block's value
    }
};
\`\`\`

- A switch **expression** must be exhaustive: for an enum, cover every constant or add \`default\`.
- If an enum gains a constant, a switch expression over it without \`default\` stops compiling when you rebuild, which is useful. Code compiled earlier fails at runtime instead (\`MatchException\` in Java 21+, \`IncompatibleClassChangeError\` before).
- Old \`case X:\` labels still fall through, even in a switch expression (which then needs \`yield\`). You can't mix arrow and colon labels in one switch.
- \`return\` isn't allowed inside a switch expression; use \`yield\`.`,
    questions: [
      {
        id: 'java-switch-expressions-1',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `int n = 2;
switch (n) {
    case 1: System.out.print("one ");
    case 2: System.out.print("two ");
    case 3: System.out.print("three ");
    default: System.out.print("many");
}`,
        options: ['two three many', 'two', 'two many', 'two three'],
        answer: 0,
        explanation:
          'Colon labels fall through to every following case until a break. Arrow labels never fall through.',
      },
      {
        id: 'java-switch-expressions-2',
        type: 'mcq',
        prompt: 'How do you produce a value from a block after -> in a switch expression?',
        options: ['yield value;', 'return value;', 'break value;', 'The last expression is used'],
        answer: 0,
        explanation:
          'yield exits the switch expression with that value. return would try to return from the enclosing method and is not allowed there.',
      },
      {
        id: 'java-switch-expressions-3',
        type: 'spot_bug',
        prompt: "Why doesn't this compile?",
        code: `enum Level { LOW, MEDIUM, HIGH }

int score(Level level) {
    return switch (level) {
        case LOW -> 1;
        case MEDIUM -> 2;
    };
}`,
        options: [
          "It isn't exhaustive: HIGH has no case and there's no default",
          "A switch expression can't be returned",
          'The labels must be qualified, like Level.LOW',
          'Arrow cases need braces',
        ],
        answer: 0,
        explanation: 'Add case HIGH -> 3; (better than a default, so new constants are caught).',
      },
    ],
  },
  {
    id: 'java-immutability',
    title: 'Designing immutable classes',
    summary: 'final fields, defensive copies and safe publication',
    body: `An immutable object's state can't change after construction. It's automatically thread-safe, can be shared and cached freely, and is a safe \`HashMap\` key.

The recipe:

- Make the class \`final\` (or its constructors private) so subclasses can't add mutable state.
- Make every field \`private final\`.
- No setters: "with" methods return a new object.
- **Defensively copy** mutable inputs in the constructor and mutable outputs in getters.

\`\`\`java
public final class Schedule {
    private final List<LocalDate> dates;

    public Schedule(List<LocalDate> dates) {
        this.dates = List.copyOf(dates);   // callers can't change ours
    }
    public List<LocalDate> dates() { return dates; }   // already unmodifiable
    public Schedule with(LocalDate d) {
        var next = new ArrayList<>(dates);
        next.add(d);
        return new Schedule(next);
    }
}
\`\`\`

- \`final\` fixes the reference, not the object: a \`final List\` can still be changed through \`add\`.
- Copy **before** validating: checking the caller's object and then copying leaves a window in which another thread can change it.
- \`String\`, \`BigDecimal\`, \`java.time\` types and records with immutable components are good building blocks; \`Date\` and arrays aren't.
- \`final\` fields are also safely published: other threads see their values once the constructor finishes, as long as \`this\` doesn't escape during construction.`,
    questions: [
      {
        id: 'java-immutability-1',
        type: 'spot_bug',
        prompt: "Why isn't Period immutable?",
        code: `public final class Period {
    private final Date start;
    public Period(Date start) { this.start = start; }
    public Date start() { return start; }
}`,
        options: [
          'Date is mutable and is shared with callers in both directions',
          'It has no setters, so it is immutable',
          'The class must be abstract',
          "final fields can't hold objects",
        ],
        answer: 0,
        explanation:
          'A caller can change the Date it passed in, or the one returned by start(). Copy both ways, or better, use Instant.',
      },
      {
        id: 'java-immutability-2',
        type: 'mcq',
        prompt: 'What does final on a List field guarantee?',
        options: [
          'The field always refers to the same list object',
          "The list's contents can't change",
          'The list is thread-safe',
          "The list can't contain null",
        ],
        answer: 0,
        explanation:
          'final stops reassignment of the field. For an unchangeable list, store an unmodifiable copy such as List.copyOf(...).',
      },
      {
        id: 'java-immutability-3',
        type: 'mcq',
        prompt: 'A constructor takes a mutable argument. What is the safe order?',
        options: [
          'Copy the argument, then validate the copy',
          'Validate the argument, then copy it',
          'Validate only; copying is optional',
          'Copy lazily in the getter',
        ],
        answer: 0,
        explanation:
          "Validating the copy means the object you checked is the one you keep. Another thread can't change it in between.",
      },
    ],
  },
  {
    id: 'java-init-order',
    title: 'Initialisation order',
    summary: 'Static blocks, field initialisers and constructors',
    body: `When a class is first used, its **static** initialisation runs once: static fields and static blocks, top to bottom. Each \`new\` then runs the instance side:

- The superclass is fully initialised first (its field initialisers, instance blocks and constructor), triggered by the implicit \`super()\`.
- Then this class's instance field initialisers and instance blocks, top to bottom.
- Then the rest of this constructor's body.

\`\`\`java
class Base {
    Base() { System.out.print("Base "); hello(); }
    void hello() { }
}
class Child extends Base {
    private String name = "child";
    Child() { System.out.print("Child "); }
    @Override void hello() { System.out.print(name + " "); }
}

new Child();   // Base null Child
\`\`\`

**Calling an overridable method from a constructor is dangerous**: the override runs before the subclass's fields are initialised, so it sees \`null\` or \`0\`.

- Static initialisation is triggered by creating an instance, calling a static method or using a non-constant static field, not by declaring a variable of the type.
- Compile-time constants (\`static final int MAX = 10;\`, \`static final String\` literals) are inlined and don't trigger it.
- An exception in a static initialiser surfaces as \`ExceptionInInitializerError\`; later uses of the class get \`NoClassDefFoundError\`.
- The holder idiom, a nested \`static class Holder { static final X INSTANCE = new X(); }\`, gives thread-safe lazy initialisation for free.`,
    questions: [
      {
        id: 'java-init-order-1',
        type: 'predict_output',
        prompt: 'What does new B() print the first time it runs?',
        code: `class A {
    static { System.out.print("sA "); }
    { System.out.print("iA "); }
    A() { System.out.print("cA "); }
}
class B extends A {
    static { System.out.print("sB "); }
    { System.out.print("iB "); }
    B() { System.out.print("cB "); }
}

new B();`,
        options: [
          'sA sB iA cA iB cB',
          'sB sA iB cB iA cA',
          'sA iA cA sB iB cB',
          'sA sB iA iB cA cB',
        ],
        answer: 0,
        explanation:
          'Static initialisers run superclass first. Then the A part of the object is built (instance block, constructor), then the B part.',
      },
      {
        id: 'java-init-order-2',
        type: 'mcq',
        prompt: 'Why is calling an overridable method from a constructor risky?',
        options: [
          "The override can run before the subclass's fields are initialised",
          "It's a compile error",
          'The superclass version always runs instead',
          'It causes a stack overflow',
        ],
        answer: 0,
        explanation:
          "Java dispatches to the override even during the superclass constructor (unlike C++), when the subclass's field initialisers haven't run yet.",
      },
      {
        id: 'java-init-order-3',
        type: 'predict_output',
        prompt: 'What does this print, if Config has not been used before?',
        code: `class Config {
    static final int MAX = 10;
    static { System.out.print("init "); }
}

System.out.println(Config.MAX);`,
        options: ['10', 'init 10', 'init', '0'],
        answer: 0,
        explanation:
          'MAX is a compile-time constant, so the value 10 is copied into the calling code and Config is never initialised.',
      },
    ],
  },
  {
    id: 'java-overloading',
    title: 'Overloading versus overriding',
    summary: 'Compile-time choice versus runtime dispatch',
    body: `**Overriding** is resolved at runtime from the object's actual class (dynamic dispatch). **Overloading** is resolved at compile time from the arguments' *declared* types.

\`\`\`java
class Printer {
    void print(Object o) { System.out.println("object"); }
    void print(String s) { System.out.println("string"); }
}
Object value = "hello";
new Printer().print(value);   // "object": the declared type is Object
\`\`\`

When several overloads could apply, the compiler searches in phases, and a match in an earlier phase wins:

- Phase 1: subtyping and widening primitive conversions only. No boxing, no varargs.
- Phase 2: boxing and unboxing allowed.
- Phase 3: varargs allowed.

\`\`\`java
void f(long x)    { System.out.println("long"); }
void f(Integer x) { System.out.println("Integer"); }
void f(int... x)  { System.out.println("varargs"); }

f(5);   // "long": widening beats boxing and varargs
\`\`\`

- Static methods are hidden, not overridden: which one runs depends on the declared type.
- Fields aren't polymorphic: a field read through a parent-typed reference uses the parent's field.
- \`@Override\` makes the compiler check you really override. Without it, a wrong parameter type silently creates an overload, as with \`equals(Point p)\` instead of \`equals(Object o)\`.`,
    questions: [
      {
        id: 'java-overloading-1',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `static void m(Object o)  { System.out.print("Object "); }
static void m(String s)  { System.out.print("String "); }
static void m(Integer i) { System.out.print("Integer "); }

Object x = 42;
m(x);
m("hi");`,
        options: ['Object String', 'Integer String', 'Object Object', 'Integer Object'],
        answer: 0,
        explanation:
          'x is declared as Object, so m(Object) is chosen at compile time, whatever it holds at runtime.',
      },
      {
        id: 'java-overloading-2',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `static void g(double d)  { System.out.print("double"); }
static void g(Integer i) { System.out.print("Integer"); }

g(7);`,
        options: ['double', 'Integer', 'Compile error: ambiguous', 'Compile error: needs a cast'],
        answer: 0,
        explanation:
          'Widening int to double is found in phase 1, before boxing to Integer is even considered.',
      },
      {
        id: 'java-overloading-3',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `class Point {
    final int x, y;
    Point(int x, int y) { this.x = x; this.y = y; }
    public boolean equals(Point other) {
        return other != null && x == other.x && y == other.y;
    }
    @Override public int hashCode() { return Objects.hash(x, y); }
}

Set<Point> set = new HashSet<>(List.of(new Point(1, 2)));
System.out.println(set.contains(new Point(1, 2)));`,
        options: ['false', 'true', 'Compile error', 'ClassCastException'],
        answer: 0,
        explanation:
          'equals(Point) overloads equals(Object) rather than overriding it. HashSet calls equals(Object), which is still identity. @Override would have caught this.',
      },
    ],
  },
  {
    id: 'java-bigdecimal',
    title: 'Money and floating point',
    summary: 'Why 0.1 + 0.2 != 0.3, and using BigDecimal safely',
    body: `\`double\` is binary floating point: most decimal fractions, like 0.1, can't be stored exactly.

\`\`\`java
System.out.println(0.1 + 0.2);          // 0.30000000000000004
System.out.println(0.1 + 0.2 == 0.3);   // false
\`\`\`

For money, use whole minor units (\`long pence\`) or \`BigDecimal\`. With \`BigDecimal\`:

- Build from a **String** or \`BigDecimal.valueOf(double)\`, never \`new BigDecimal(0.1)\`, which keeps the binary error: \`0.1000000000000000055511151231257827…\`.
- \`equals\` compares value **and scale**: \`2.0\` and \`2.00\` aren't equal. Use \`compareTo(...) == 0\` for numeric equality.
- \`divide\` throws \`ArithmeticException\` when the result doesn't terminate (1 / 3) unless you give a scale and rounding mode: \`a.divide(b, 2, RoundingMode.HALF_EVEN)\`.
- \`BigDecimal\` is immutable: \`total.add(x)\` returns a new value. Ignoring the result is a common bug.
- \`HALF_EVEN\` (banker's rounding) avoids the upward drift of \`HALF_UP\` over many roundings.
- To compare doubles, use a tolerance: \`Math.abs(a - b) < 1e-9\`.`,
    questions: [
      {
        id: 'java-bigdecimal-1',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `var a = new BigDecimal("1.10");
var b = new BigDecimal("1.1");
System.out.println(a.equals(b) + " " + (a.compareTo(b) == 0));`,
        options: ['false true', 'true true', 'false false', 'true false'],
        answer: 0,
        explanation:
          'Same value, different scale (2 versus 1). equals checks both; compareTo checks only the value.',
      },
      {
        id: 'java-bigdecimal-2',
        type: 'spot_bug',
        prompt: 'Why is the total always zero?',
        code: `BigDecimal total = BigDecimal.ZERO;
for (Item item : basket) {
    total.add(item.price());
}
return total;`,
        options: [
          'add returns a new BigDecimal, and the result is thrown away',
          "BigDecimal.ZERO is a constant that can't be added to",
          'The loop needs an index',
          'add needs a MathContext',
        ],
        answer: 0,
        explanation: 'Write total = total.add(item.price());',
      },
      {
        id: 'java-bigdecimal-3',
        type: 'predict_output',
        prompt: 'What happens?',
        code: `var r = BigDecimal.ONE.divide(new BigDecimal("3"));
System.out.println(r);`,
        options: [
          'ArithmeticException: non-terminating decimal expansion',
          'Prints 0.3333333333333333',
          'Prints 0.33',
          'Prints 0',
        ],
        answer: 0,
        explanation:
          "Without a scale or MathContext, divide must return the exact result, which 1/3 doesn't have.",
      },
    ],
  },
  {
    id: 'java-time',
    title: 'java.time: picking the right type',
    summary: 'Instant, local and zoned times, Duration and Period',
    body: `\`java.time\` (Java 8+) replaces \`Date\` and \`Calendar\` with immutable, clearly named types:

- \`Instant\`: a point on the timeline (UTC). Use it for timestamps, logs and storage.
- \`LocalDate\`, \`LocalTime\`, \`LocalDateTime\`: wall-clock values with **no time zone**, like a birthday or "the gym opens at 07:00".
- \`ZonedDateTime\`: a local date and time in a zone such as \`Europe/London\`, with its daylight-saving rules.
- \`OffsetDateTime\`: a fixed offset such as \`+01:00\`, with no DST rules; common in APIs and databases.
- \`Duration\` is time-based (seconds, nanos); \`Period\` is date-based (years, months, days).

\`\`\`java
var meeting = ZonedDateTime.of(
    LocalDateTime.of(2026, 3, 28, 9, 0), ZoneId.of("Europe/London"));

meeting.plusDays(1);              // 29 Mar, 09:00: same wall-clock time
meeting.plus(Duration.ofDays(1)); // 29 Mar, 10:00: exactly 24 hours later
\`\`\`

UK clocks go forward on 29 March 2026, so "one day later" and "24 hours later" differ.

- Pass in a \`Clock\` (\`LocalDate.now(clock)\`) so time-dependent code can be tested.
- In format patterns, \`yyyy\` is the year; \`YYYY\` is the week-based year, which is wrong around New Year.
- Every type is immutable: \`date.plusDays(1)\` returns a new object.`,
    questions: [
      {
        id: 'java-time-1',
        type: 'mcq',
        prompt:
          'Which type should record when an order was placed, so orders sort correctly across time zones?',
        options: ['Instant', 'LocalDateTime', 'LocalDate', 'LocalTime'],
        answer: 0,
        explanation:
          'An Instant is an absolute point in time. A LocalDateTime has no zone, so 09:00 in London and 09:00 in New York look identical.',
      },
      {
        id: 'java-time-2',
        type: 'mcq',
        prompt:
          'UK clocks go forward overnight. zdt is Saturday 09:00 in Europe/London. Which gives Sunday 09:00?',
        options: [
          'zdt.plusDays(1)',
          'zdt.plus(Duration.ofDays(1))',
          'zdt.plusHours(24)',
          'zdt.plusSeconds(86_400)',
        ],
        answer: 0,
        explanation:
          'plusDays works on the calendar and keeps the wall-clock time. The others add exactly 24 hours, giving 10:00.',
      },
      {
        id: 'java-time-3',
        type: 'spot_bug',
        prompt: "What's the bug?",
        code: `var fmt = DateTimeFormatter.ofPattern("dd/MM/YYYY");
System.out.println(LocalDate.of(2025, 12, 29).format(fmt));`,
        options: [
          'YYYY is the week-based year: this prints 29/12/2026',
          'MM means minutes',
          'dd should be DD',
          "LocalDate can't be formatted with a pattern",
        ],
        answer: 0,
        explanation:
          '29 December 2025 falls in the first week of 2026, so the week-based year is 2026. Use yyyy (or uuuu).',
      },
    ],
  },
  {
    id: 'java-instanceof-patterns',
    title: 'Pattern matching with instanceof',
    summary: 'Flow scoping and record deconstruction',
    body: `\`instanceof\` with a pattern tests and casts in one step (Java 16):

\`\`\`java
if (obj instanceof String s && !s.isBlank()) {
    System.out.println(s.length());
}
\`\`\`

The pattern variable is in scope wherever the compiler can prove the match succeeded (**flow scoping**):

\`\`\`java
if (!(obj instanceof Integer n)) {
    return;
}
System.out.println(n + 1);   // n is in scope here
\`\`\`

- With \`||\` it doesn't work: in \`obj instanceof String s || s.isEmpty()\`, the match may have failed on the right, so using \`s\` there is a compile error.
- \`null instanceof X\` is always false, so a pattern never binds null.
- Record patterns (Java 21) deconstruct, and can nest:

\`\`\`java
record Point(int x, int y) {}
record Line(Point from, Point to) {}

if (shape instanceof Line(Point(var x1, var y1), Point to)) {
    System.out.println(x1 + "," + y1 + " to " + to);
}
\`\`\`

- In \`equals\`, \`return o instanceof Point p && x == p.x && y == p.y;\` replaces the old cast dance.`,
    questions: [
      {
        id: 'java-instanceof-patterns-1',
        type: 'spot_bug',
        prompt: "Why doesn't this compile?",
        code: `if (value instanceof String s || s.length() > 3) {
    System.out.println("long text");
}`,
        options: [
          "s isn't in scope on the right of ||, because the match may have failed",
          'instanceof patterns need Java 21',
          "String can't be used as a pattern type",
          'The condition needs extra parentheses',
        ],
        answer: 0,
        explanation:
          'The right side of || only runs when the left is false, so s is never bound there. With && it would be fine.',
      },
      {
        id: 'java-instanceof-patterns-2',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `Object o = null;
if (o instanceof String s) {
    System.out.println("string " + s);
} else {
    System.out.println("not a string");
}`,
        options: ['not a string', 'string null', 'NullPointerException', 'Compile error'],
        answer: 0,
        explanation: 'instanceof is false for null, so the pattern never matches it.',
      },
      {
        id: 'java-instanceof-patterns-3',
        type: 'mcq',
        prompt:
          'Given record Pair(Object a, Object b), which pattern matches when the first element is an Integer and binds it?',
        options: [
          'p instanceof Pair(Integer i, var b)',
          'p instanceof Pair<Integer>(i, b)',
          'p instanceof Pair && p.a() instanceof i',
          'p instanceof Pair(i: Integer, b)',
        ],
        answer: 0,
        explanation:
          'A record pattern lists a pattern for each component, in order. Integer i also tests the type; var b matches anything.',
      },
    ],
  },
  {
    id: 'java-sequenced-collections',
    title: 'Sequenced collections (Java 21)',
    summary: 'getFirst, getLast, reversed and friends',
    body: `Java 21 added \`SequencedCollection\`, \`SequencedSet\` and \`SequencedMap\`: shared interfaces for collections with a defined order. \`List\`, \`Deque\`, \`LinkedHashSet\`, \`SortedSet\`, \`LinkedHashMap\` and \`SortedMap\` all fit.

\`\`\`java
List<String> steps = new ArrayList<>(List.of("warm up", "drill", "cool down"));
steps.getFirst();          // "warm up"   (was steps.get(0))
steps.getLast();           // "cool down" (was steps.get(steps.size() - 1))
steps.reversed();          // a reversed VIEW, not a copy

var recent = new LinkedHashMap<String, Integer>();
recent.put("a", 1);
recent.put("b", 2);
recent.firstEntry();       // a=1
recent.pollLastEntry();    // removes and returns b=2
recent.putFirst("z", 0);   // inserts (or moves) z at the front
\`\`\`

- \`getFirst()\` and \`getLast()\` throw \`NoSuchElementException\` on an empty collection.
- \`reversed()\` is a live view: changes to the original show through it.
- \`addFirst\` and \`addLast\` throw \`UnsupportedOperationException\` on unmodifiable lists like \`List.of(...)\`, and on sorted sets, whose order comes from the comparator.
- \`HashSet\` and \`HashMap\` aren't sequenced: they have no defined order.`,
    questions: [
      {
        id: 'java-sequenced-collections-1',
        type: 'mcq',
        prompt: 'What does getFirst() do on an empty ArrayList?',
        options: [
          'Throws NoSuchElementException',
          'Returns null',
          'Throws IndexOutOfBoundsException',
          'Returns Optional.empty()',
        ],
        answer: 0,
        explanation:
          'The sequenced methods consistently throw NoSuchElementException, unlike get(0), which throws IndexOutOfBoundsException.',
      },
      {
        id: 'java-sequenced-collections-2',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `var list = new ArrayList<>(List.of(1, 2, 3));
var rev = list.reversed();
list.add(4);
System.out.println(rev);`,
        options: ['[4, 3, 2, 1]', '[3, 2, 1]', '[1, 2, 3, 4]', 'UnsupportedOperationException'],
        answer: 0,
        explanation: 'reversed() returns a view, so it reflects later changes to the list.',
      },
      {
        id: 'java-sequenced-collections-3',
        type: 'mcq',
        prompt: 'Which of these is NOT a SequencedCollection?',
        options: ['HashSet', 'ArrayDeque', 'LinkedHashSet', 'TreeSet'],
        answer: 0,
        explanation:
          'HashSet has no defined iteration order. ArrayDeque is a Deque, and LinkedHashSet and TreeSet are SequencedSets.',
      },
    ],
  },
];
