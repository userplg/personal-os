import type { Topic } from '../../domain';

/* Java track, lessons 11–20. Ids are permanent: progress is stored against them. */

export const JAVA_PART_2: Topic[] = [
  {
    id: 'java-fail-fast',
    title: 'ConcurrentModificationException',
    summary: 'Fail-fast iterators and safe removal',
    body: `Most \`java.util\` collections have **fail-fast** iterators: if the collection is structurally changed during iteration by anything other than the iterator itself, the next \`next()\` throws \`ConcurrentModificationException\`. No threads needed:

\`\`\`java
List<String> names = new ArrayList<>(List.of("", "ana", "ben"));
for (String n : names) {
    if (n.isEmpty()) names.remove(n);   // CME on the next iteration
}
\`\`\`

Safe ways to remove while iterating:

\`\`\`java
names.removeIf(String::isEmpty);            // simplest

Iterator<String> it = names.iterator();
while (it.hasNext()) {
    if (it.next().isEmpty()) it.remove();   // through the iterator
}
\`\`\`

- Fail-fast is best effort, not a guarantee. Removing the second-to-last element can end the loop quietly, because \`hasNext()\` returns false before the check runs.
- Concurrent collections (\`ConcurrentHashMap\`, \`CopyOnWriteArrayList\`) have weakly consistent iterators that never throw it.
- Changing a \`Map\` while iterating its \`keySet()\` or \`entrySet()\` is the same problem; use \`map.entrySet().removeIf(...)\`.`,
    questions: [
      {
        id: 'java-fail-fast-1',
        type: 'predict_output',
        prompt: 'What happens?',
        code: `var list = new ArrayList<>(List.of(1, 2, 3, 4));
for (Integer n : list) {
    if (n == 1) list.remove(n);
}
System.out.println(list);`,
        options: [
          'ConcurrentModificationException',
          'Prints [2, 3, 4]',
          'Prints [1, 2, 3, 4]',
          'IndexOutOfBoundsException',
        ],
        answer: 0,
        explanation:
          "remove(n) with an Integer removes the value 1 directly from the list, so the loop's iterator detects the change on its next call to next().",
      },
      {
        id: 'java-fail-fast-2',
        type: 'mcq',
        prompt: 'Which safely removes every blank string from an ArrayList<String>?',
        options: [
          'list.removeIf(String::isBlank);',
          'for (String s : list) if (s.isBlank()) list.remove(s);',
          'list.stream().filter(String::isBlank).forEach(list::remove);',
          'for (int i = 0; i < list.size(); i++) if (list.get(i).isBlank()) list.remove(i);',
        ],
        answer: 0,
        explanation:
          'The for-each and stream versions modify the list mid-iteration. The index loop skips the element after each removal, so two blanks in a row survive.',
      },
      {
        id: 'java-fail-fast-3',
        type: 'mcq',
        prompt: 'You iterate a ConcurrentHashMap while another thread adds entries. What happens?',
        options: [
          'No exception; the iterator may or may not see the new entries',
          'ConcurrentModificationException',
          'The other thread blocks until iteration ends',
          'The iterator always sees the new entries',
        ],
        answer: 0,
        explanation:
          'Iterators of concurrent collections are weakly consistent: they reflect the map at some point at or after their creation, and never throw CME.',
      },
    ],
  },
  {
    id: 'java-comparators',
    title: 'Comparable and Comparator',
    summary: 'Building orderings without subtle bugs',
    body: `\`Comparable\` gives a type its natural order (\`compareTo\`). \`Comparator\` is an external order that you can build fluently:

\`\`\`java
Comparator<Employee> order = Comparator
    .comparing(Employee::department)
    .thenComparing(Employee::salary, Comparator.reverseOrder())
    .thenComparing(Employee::name, String.CASE_INSENSITIVE_ORDER);

employees.sort(order);
\`\`\`

- Never write \`return a.value - b.value;\`: the subtraction can overflow and flip the sign. Use \`Integer.compare\` or \`Comparator.comparingInt\`.
- \`comparing\` throws \`NullPointerException\` on a null key; wrap with \`Comparator.nullsFirst(...)\` or \`nullsLast(...)\`.
- \`TreeSet\` and \`TreeMap\` use the comparator, not \`equals\`, to decide whether two elements are the same. A comparator that returns 0 for different objects silently drops one.
- Ideally \`compareTo\` is consistent with \`equals\`. \`BigDecimal\` isn't: \`1.0\` and \`1.00\` compare as equal but aren't \`equals\`.
- \`List.sort\` is stable: equal elements keep their relative order.`,
    questions: [
      {
        id: 'java-comparators-1',
        type: 'spot_bug',
        prompt:
          "What's wrong with this comparator? (balance() returns an int that can be negative.)",
        code: `Comparator<Account> byBalance =
    (a, b) -> a.balance() - b.balance();`,
        options: [
          'The subtraction can overflow and give the wrong sign',
          "Lambdas can't implement Comparator",
          'It sorts in descending order',
          'Nothing: this is the idiomatic way',
        ],
        answer: 0,
        explanation:
          'For example Integer.MAX_VALUE - (-1) overflows to a negative number. Use Comparator.comparingInt(Account::balance).',
      },
      {
        id: 'java-comparators-2',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `var set = new TreeSet<String>(Comparator.comparing(String::length));
set.addAll(List.of("ab", "cd", "efg"));
System.out.println(set);`,
        options: ['[ab, efg]', '[ab, cd, efg]', '[cd, efg]', '[efg, ab, cd]'],
        answer: 0,
        explanation:
          '"cd" has the same length as "ab", so the comparator returns 0 and TreeSet treats it as a duplicate.',
      },
      {
        id: 'java-comparators-3',
        type: 'mcq',
        prompt: 'Which sorts people by age, oldest first, then by name A to Z?',
        options: [
          'comparing(Person::age).reversed().thenComparing(Person::name)',
          'comparing(Person::age).thenComparing(Person::name).reversed()',
          'comparing(Person::name).thenComparing(Person::age).reversed()',
          'comparing(Person::age, reverseOrder()).reversed()',
        ],
        answer: 0,
        explanation:
          'reversed() flips everything built so far. Reverse the age comparison first, then add the name tie-breaker.',
      },
    ],
  },
  {
    id: 'java-strings',
    title: 'Strings: immutability and the pool',
    summary: 'Interning, == versus equals, and concatenation',
    body: `\`String\` is immutable: every "change" makes a new object. String literals are interned in the string pool, so identical literals share one instance, while \`new String(...)\` and runtime concatenation make new ones.

\`\`\`java
String a = "java";
String b = "java";
String c = new String("java");
String d = "ja" + "va";        // constant expression: folded at compile time
String part = "ja";
String e = part + "va";        // built at runtime

a == b;          // true  (same pooled literal)
a == c;          // false
a == d;          // true
a == e;          // false
a == e.intern(); // true
\`\`\`

- Compare content with \`equals\` (or \`equalsIgnoreCase\`); \`==\` compares references.
- Declaring \`final String part = "ja";\` makes \`part + "va"\` a constant expression, so it's pooled too.
- Concatenating in a loop copies the whole string every time; use a \`StringBuilder\`. A single \`a + b + c\` expression is already optimised by the compiler.
- Immutability is why strings are safe \`HashMap\` keys and can cache their hash code.`,
    questions: [
      {
        id: 'java-strings-1',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `String s1 = "hello";
String s2 = "hel";
String s3 = s2 + "lo";
System.out.println((s1 == s3) + " " + s1.equals(s3));`,
        options: ['false true', 'true true', 'false false', 'true false'],
        answer: 0,
        explanation:
          's2 is not a constant, so s3 is built at runtime as a new String with the same content.',
      },
      {
        id: 'java-strings-2',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `final String prefix = "hel";
String s = prefix + "lo";
System.out.println(s == "hello");`,
        options: ['true', 'false', 'Compile error', 'It depends on the JVM'],
        answer: 0,
        explanation:
          'A final variable initialised with a constant is itself a constant, so prefix + "lo" is folded at compile time to the pooled literal "hello".',
      },
      {
        id: 'java-strings-3',
        type: 'mcq',
        prompt: 'Why is building a long string with += in a loop slow?',
        options: [
          'Each += copies the whole string into a new object, so the work grows quadratically',
          'String takes a lock on every change',
          'The string pool fills up and triggers garbage collection',
          '+= converts characters to bytes',
        ],
        answer: 0,
        explanation:
          'Strings are immutable, so each step allocates and copies. A StringBuilder appends in place.',
      },
    ],
  },
  {
    id: 'java-modern-strings',
    title: 'Modern String methods and text blocks',
    summary: 'strip, isBlank, codePoints and """ literals',
    body: `Java 11–17 added String methods that replace common utility code:

- \`isBlank()\`: empty or only whitespace. \`strip()\`, \`stripLeading()\` and \`stripTrailing()\` understand Unicode whitespace; \`trim()\` only removes characters up to U+0020.
- \`repeat(n)\`, \`lines()\` (a stream of lines), \`indent(n)\` and \`formatted(...)\`, the instance form of \`String.format\`.
- \`length()\` and \`chars()\` count UTF-16 code units. Use \`codePoints()\` for characters outside the Basic Multilingual Plane, such as emoji.

Text blocks (Java 15) are multi-line literals:

\`\`\`java
String json = """
    {
      "name": "%s",
      "level": %d
    }
    """.formatted(name, level);
\`\`\`

- The opening \`"""\` must be followed by a line break.
- Common indentation is removed, measured from the least-indented line, **counting the closing \`"""\`**.
- A closing \`"""\` on its own line adds a trailing newline; put it straight after the text to avoid one.
- \`\\\` at the end of a line joins it to the next; \`\\s\` keeps a space that would otherwise be stripped.`,
    questions: [
      {
        id: 'java-modern-strings-1',
        type: 'predict_output',
        prompt: 'U+2003 is an em space. What does this print?',
        code: `String s = "\\u2003hi\\u2003";
System.out.println(s.trim().length() + " " + s.strip().length());`,
        options: ['4 2', '2 2', '4 4', '2 4'],
        answer: 0,
        explanation:
          'trim() only removes characters up to U+0020, so the em spaces stay. strip() uses Character.isWhitespace, which includes them.',
      },
      {
        id: 'java-modern-strings-2',
        type: 'mcq',
        prompt: 'What is the value of t?',
        code: `String t = """
    a
      b
    """;`,
        options: ['"a\\n  b\\n"', '"    a\\n      b\\n"', '"a\\nb\\n"', '"a\\n  b"'],
        answer: 0,
        explanation:
          'The four spaces shared by every line (including the closing delimiter) are removed, the extra two before b stay, and the closing """ on its own line adds a final newline.',
      },
      {
        id: 'java-modern-strings-3',
        type: 'mcq',
        prompt: 'Which returns 3 for the string "👍ok"?',
        options: [
          's.codePoints().count()',
          's.length()',
          's.chars().count()',
          's.getBytes(StandardCharsets.UTF_8).length',
        ],
        answer: 0,
        explanation:
          'The emoji is one code point but two UTF-16 code units, so length() and chars() give 4. In UTF-8 it takes 4 bytes, making 6 in total.',
      },
    ],
  },
  {
    id: 'java-boxing',
    title: 'Autoboxing pitfalls',
    summary: 'Integer caching, null unboxing and remove(int)',
    body: `The compiler converts between primitives and wrappers automatically. Convenient, but it hides three classic bugs.

**1. \`==\` on wrappers compares references.** \`Integer.valueOf\` caches -128 to 127, so small values happen to work:

\`\`\`java
Integer a = 127, b = 127;
Integer c = 128, d = 128;
a == b;       // true  (cached)
c == d;       // false (separate objects)
c.equals(d);  // true
\`\`\`

**2. Unboxing \`null\` throws \`NullPointerException\`.**

\`\`\`java
Map<String, Integer> stock = new HashMap<>();
int n = stock.get("apples");   // NPE: get returned null
\`\`\`

Use \`getOrDefault("apples", 0)\`.

**3. Overload surprises.** On a \`List<Integer>\`, \`remove(1)\` removes the element at **index** 1, because \`remove(int)\` matches before boxing is considered. Write \`remove(Integer.valueOf(1))\` to remove the value.

- Boxing in hot loops allocates (\`Long sum; sum += x;\`); use primitives or \`LongStream\`.
- A ternary mixing \`Integer\` and \`int\` unboxes: \`flag ? maybeNull : 0\` throws NPE when \`maybeNull\` is null.`,
    questions: [
      {
        id: 'java-boxing-1',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `List<Integer> list = new ArrayList<>(List.of(10, 20, 30));
list.remove(1);
list.remove(Integer.valueOf(10));
System.out.println(list);`,
        options: ['[30]', '[20, 30]', '[10, 30]', '[20]'],
        answer: 0,
        explanation:
          'remove(1) removes index 1 (the 20); remove(Integer.valueOf(10)) removes the value 10.',
      },
      {
        id: 'java-boxing-2',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `Long x = 1000L, y = 1000L;
System.out.println((x == y) + " " + x.equals(y) + " " + x.equals(1000));`,
        options: ['false true false', 'true true true', 'false true true', 'true true false'],
        answer: 0,
        explanation:
          '1000 is outside the cache, so x and y are different objects. And 1000 boxes to an Integer, which is never equal to a Long.',
      },
      {
        id: 'java-boxing-3',
        type: 'spot_bug',
        prompt: 'What can go wrong here?',
        code: `Integer discount = customer.discountOrNull();
int price = isMember ? discount : 0;`,
        options: [
          'NullPointerException when isMember is true and discount is null',
          'Nothing: null becomes 0',
          'Compile error: mixed types in a ternary',
          'ClassCastException',
        ],
        answer: 0,
        explanation:
          'With an Integer and an int, the ternary has type int, so discount is unboxed.',
      },
    ],
  },
  {
    id: 'java-exceptions',
    title: 'Checked exceptions and try-with-resources',
    summary: 'Closing resources and suppressed exceptions',
    body: `Checked exceptions (subclasses of \`Exception\` that aren't \`RuntimeException\`) must be caught or declared; unchecked ones (\`RuntimeException\`, \`Error\`) needn't be. Use checked exceptions for recoverable conditions the caller should handle, unchecked for programming errors.

try-with-resources closes anything \`AutoCloseable\`, in **reverse** order of declaration, even when the body throws:

\`\`\`java
try (var in = Files.newInputStream(src);
     var out = Files.newOutputStream(dst)) {
    in.transferTo(out);
}   // out is closed first, then in
\`\`\`

- If the body throws and \`close()\` throws too, the body's exception wins and the close exception is attached as **suppressed** (\`e.getSuppressed()\`). With a hand-written \`finally\`, the close exception would replace the original.
- Java 9+ accepts an effectively final variable: \`try (conn) { ... }\`.
- When wrapping, keep the cause: \`throw new StorageException("save failed", e);\`.
- Lambdas for \`java.util.function\` interfaces can't throw checked exceptions; wrap them, e.g. in \`UncheckedIOException\`.`,
    questions: [
      {
        id: 'java-exceptions-1',
        type: 'mcq',
        prompt:
          'In a try-with-resources, the body throws IOException A, then close() throws IOException B. What does the caller catch?',
        options: [
          'A, with B in getSuppressed()',
          'B, with A as its cause',
          'Both, wrapped together',
          'Only B; A is lost',
        ],
        answer: 0,
        explanation:
          'The original failure is the one that matters, so try-with-resources keeps it and records the close failure as suppressed.',
      },
      {
        id: 'java-exceptions-2',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `record R(String n) implements AutoCloseable {
    public void close() { System.out.print("close " + n + " "); }
}

try (var a = new R("a"); var b = new R("b")) {
    System.out.print("body ");
}`,
        options: ['body close b close a', 'body close a close b', 'close a close b body', 'body'],
        answer: 0,
        explanation: 'Resources are closed in reverse order of declaration, after the body.',
      },
      {
        id: 'java-exceptions-3',
        type: 'mcq',
        prompt: 'Which of these is an unchecked exception?',
        options: [
          'IllegalArgumentException',
          'IOException',
          'InterruptedException',
          'SQLException',
        ],
        answer: 0,
        explanation: 'IllegalArgumentException extends RuntimeException; the others are checked.',
      },
    ],
  },
  {
    id: 'java-finally',
    title: 'What finally really does',
    summary: 'Saved return values and swallowed exceptions',
    body: `A \`finally\` block runs whether the \`try\` completes normally, returns or throws. Two details trip people up.

**The return value is computed before \`finally\` runs.**

\`\`\`java
static int count() {
    int x = 1;
    try {
        return x;      // the value 1 is saved here
    } finally {
        x = 2;         // changes the variable, not the saved value
    }
}   // returns 1
\`\`\`

For a reference, the *reference* is saved, so changes to the object made in \`finally\` are visible to the caller.

**A \`return\` (or \`throw\`) in \`finally\` overrides everything**, including an exception in flight, which is silently discarded:

\`\`\`java
static int risky() {
    try {
        throw new IllegalStateException("lost!");
    } finally {
        return 0;      // the exception disappears
    }
}
\`\`\`

- Never return from \`finally\`; compilers and linters warn about it.
- \`finally\` doesn't run if the JVM stops (\`System.exit\`, a crash, a killed process).
- Prefer try-with-resources to \`finally\` for cleanup.`,
    questions: [
      {
        id: 'java-finally-1',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `static String test() {
    StringBuilder sb = new StringBuilder("a");
    try {
        return sb.append("b").toString();
    } finally {
        sb.append("c");
    }
}

System.out.println(test());`,
        options: ['ab', 'abc', 'a', 'ac'],
        answer: 0,
        explanation:
          'toString() creates the String "ab" before finally runs; appending to the builder afterwards doesn\'t change that String.',
      },
      {
        id: 'java-finally-2',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `static StringBuilder test() {
    StringBuilder sb = new StringBuilder("a");
    try {
        return sb;
    } finally {
        sb.append("c");
    }
}

System.out.println(test());`,
        options: ['ac', 'a', 'c', 'Compile error'],
        answer: 0,
        explanation:
          'The saved return value is a reference to the same builder, and finally changes that builder.',
      },
      {
        id: 'java-finally-3',
        type: 'predict_output',
        prompt: 'What happens?',
        code: `static int f() {
    try {
        throw new RuntimeException("boom");
    } finally {
        return 42;
    }
}

System.out.println(f());`,
        options: [
          'Prints 42',
          'RuntimeException: boom',
          'Compile error: unreachable code',
          'Prints 0',
        ],
        answer: 0,
        explanation:
          'The return in finally replaces the pending exception, which is lost. It compiles, with a warning.',
      },
    ],
  },
  {
    id: 'java-nested-classes',
    title: 'Inner classes, nested classes and leaks',
    summary: 'Static nested versus inner, and the hidden reference',
    body: `A class declared inside another is either:

- **static nested**: just a class in the outer one's namespace, with no link to an outer instance.
- **inner** (non-static): tied to an instance of the outer class, reaching its fields through a hidden reference to \`Outer.this\`. Anonymous and local classes declared in instance methods are inner classes too.

That reference is a classic memory leak: a long-lived listener, task or cache entry implemented as an inner class keeps the whole outer object alive.

\`\`\`java
class Screen {
    private final byte[] bitmap = new byte[10_000_000];

    Runnable task() {
        return new Runnable() {     // holds Screen.this
            public void run() {
                System.out.println("pixels: " + bitmap.length);
            }
        };
    }
}
\`\`\`

- Make nested classes \`static\` unless they really need the outer instance.
- A lambda only captures \`this\` if its body uses \`this\` or an instance member. \`() -> System.out.println("tick")\` captures nothing.
- Creating an inner instance from outside needs an outer one: \`outer.new Inner()\`.
- Since Java 16, inner classes may declare static members.`,
    questions: [
      {
        id: 'java-nested-classes-1',
        type: 'mcq',
        prompt: 'Why can a non-static inner class cause a memory leak?',
        options: [
          'It holds a reference to its enclosing instance, keeping that alive',
          "It's allocated in the old generation",
          'Inner classes are never garbage collected',
          'It copies every field of the outer class',
        ],
        answer: 0,
        explanation:
          'While the inner object is reachable (say, registered as a listener), so is the outer object it refers to.',
      },
      {
        id: 'java-nested-classes-2',
        type: 'mcq',
        prompt:
          'Which of these, created in an instance method, does NOT keep a reference to the enclosing object?',
        options: [
          'A lambda that uses no instance members',
          'An anonymous Runnable that reads an instance field',
          'A local class that calls an instance method',
          'An inner class instance that reads outer fields',
        ],
        answer: 0,
        explanation:
          "A lambda captures only what its body uses. The others all need Outer.this to reach the instance's members.",
      },
      {
        id: 'java-nested-classes-3',
        type: 'mcq',
        prompt:
          'How do you create an instance of the non-static class Outer.Inner from outside Outer?',
        options: [
          'outer.new Inner()',
          'new Outer.Inner()',
          'Outer.Inner.create()',
          'new Inner(outer)',
        ],
        answer: 0,
        explanation:
          'An inner instance needs an outer instance to belong to. new Outer.Inner() only works for a static nested class.',
      },
    ],
  },
  {
    id: 'java-lambdas',
    title: 'Lambdas, capture and method references',
    summary: 'Effectively final variables and the four kinds of reference',
    body: `A lambda can use local variables from the enclosing scope only if they're **effectively final** (never reassigned). It captures the value, not the variable.

\`\`\`java
int count = 0;
list.forEach(x -> count++);        // compile error: count isn't effectively final

var counter = new AtomicInteger();
list.forEach(x -> counter.incrementAndGet());   // fine: the reference never changes
\`\`\`

The four kinds of method reference:

- static: \`Integer::parseInt\` is \`s -> Integer.parseInt(s)\`
- bound instance: \`System.out::println\`, \`prefix::concat\`. The receiver is evaluated **once, when the reference is created**.
- unbound instance: \`String::length\` is \`s -> s.length()\`; the first argument becomes the receiver
- constructor: \`ArrayList::new\`

Also:

- Inside a lambda, \`this\` is the enclosing instance. Inside an anonymous class, \`this\` is the anonymous object.
- A lambda doesn't open a new scope for names: a parameter with the same name as a local variable is a compile error.`,
    questions: [
      {
        id: 'java-lambdas-1',
        type: 'spot_bug',
        prompt: "Why doesn't this compile?",
        code: `String prefix = "id-";
if (legacy) prefix = "ID_";
List<String> ids = keys.stream()
    .map(k -> prefix + k)
    .toList();`,
        options: [
          "prefix is reassigned, so it isn't effectively final",
          'toList() needs Java 21',
          "+ can't be used inside a lambda",
          'map needs a method reference',
        ],
        answer: 0,
        explanation: 'Assign it once: String prefix = legacy ? "ID_" : "id-";',
      },
      {
        id: 'java-lambdas-2',
        type: 'mcq',
        prompt: 'Used as a Comparator<String>, String::compareToIgnoreCase is equivalent to…',
        options: [
          '(a, b) -> a.compareToIgnoreCase(b)',
          'a -> a.compareToIgnoreCase(a)',
          '(a, b) -> String.compareToIgnoreCase(a, b)',
          '() -> compareToIgnoreCase()',
        ],
        answer: 0,
        explanation:
          'An unbound instance method reference uses the first argument as the receiver and passes the rest as arguments.',
      },
      {
        id: 'java-lambdas-3',
        type: 'predict_output',
        prompt: 'What happens?',
        code: `String name = null;
Runnable r1 = () -> name.length();
System.out.println("made r1");
Runnable r2 = name::length;
System.out.println("made r2");`,
        options: [
          'Prints made r1, then throws NullPointerException',
          'Prints made r1 and made r2',
          'NullPointerException before anything prints',
          'Compile error',
        ],
        answer: 0,
        explanation:
          "A bound method reference evaluates (and null-checks) its receiver when it's created. The lambda only touches name when it runs.",
      },
    ],
  },
  {
    id: 'java-default-methods',
    title: 'Interfaces: default, static and private methods',
    summary: 'And the rules when two defaults collide',
    body: `Since Java 8, interfaces can have \`default\` methods (inherited implementations) and \`static\` methods. Since Java 9, they can have \`private\` helper methods.

\`\`\`java
interface Greeter {
    String name();
    default String greet() { return "Hello, " + clean(name()); }
    private String clean(String s) { return s.strip(); }
    static Greeter of(String n) { return () -> n; }
}
\`\`\`

When more than one implementation of a method is inherited, three rules decide:

- **Classes win**: a method from the class or any superclass beats any interface default.
- **The more specific interface wins**: if \`B extends A\` and both define \`hello()\`, \`B\`'s version is used.
- Otherwise it's ambiguous and **won't compile**. The class must override, and can pick one with \`A.super.hello()\`.

\`\`\`java
interface A { default String hi() { return "A"; } }
interface B { default String hi() { return "B"; } }
class C implements A, B {
    public String hi() { return A.super.hi() + B.super.hi(); }  // required
}
\`\`\`

- Static interface methods aren't inherited: call \`Greeter.of(...)\`, never \`Impl.of(...)\`.
- A default method can't override \`equals\`, \`hashCode\` or \`toString\` (compile error).`,
    questions: [
      {
        id: 'java-default-methods-1',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `interface Animal { default String sound() { return "..."; } }
class Base { public String sound() { return "base"; } }
class Dog extends Base implements Animal { }

System.out.println(new Dog().sound());`,
        options: ['base', '...', 'Compile error: ambiguous', 'base...'],
        answer: 0,
        explanation: 'Classes win: the method inherited from Base beats the interface default.',
      },
      {
        id: 'java-default-methods-2',
        type: 'mcq',
        prompt:
          "Class C implements interfaces A and B, which both declare default String hi(). C doesn't override hi(). What happens?",
        options: [
          'Compile error: C must override hi()',
          "A's hi() is used because it's listed first",
          "B's hi() is used because it's listed last",
          'A runtime exception when hi() is called',
        ],
        answer: 0,
        explanation:
          'Neither interface is more specific, so the compiler makes you choose, e.g. with A.super.hi().',
      },
      {
        id: 'java-default-methods-3',
        type: 'mcq',
        prompt: 'Which of these can an interface declare?',
        options: [
          'A private helper method',
          'An instance field',
          'A protected method',
          'A constructor',
        ],
        answer: 0,
        explanation:
          'Private methods arrived in Java 9 to share code between defaults. Interface fields are always public static final constants.',
      },
    ],
  },
];
