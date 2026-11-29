import type { Topic } from '../../domain';

/* Java track, lessons 1–10. Ids are permanent: progress is stored against them. */

export const JAVA_PART_1: Topic[] = [
  {
    id: 'java-equals-hashcode',
    title: 'equals and hashCode',
    summary: 'The contract hash-based collections rely on',
    body: `Two objects that are \`equals\` **must** have the same \`hashCode\`. Hash-based collections (\`HashMap\`, \`HashSet\`) first find a bucket by hash, then compare with \`equals\`. Break the contract and lookups fail silently.

\`\`\`java
class Point {
    final int x, y;
    Point(int x, int y) { this.x = x; this.y = y; }

    @Override public boolean equals(Object o) {
        return o instanceof Point p && p.x == x && p.y == y;
    }
    // no hashCode override!
}

Set<Point> set = new HashSet<>();
set.add(new Point(1, 2));
set.contains(new Point(1, 2)); // almost certainly false
\`\`\`

Rules worth remembering:

- Override both or neither. \`Objects.hash(x, y)\` is an easy, correct \`hashCode\`.
- Use only fields that \`equals\` uses, and prefer immutable ones: if a field changes while the object is in a \`HashSet\`, it's stranded in the wrong bucket.
- \`equals\` must be reflexive, symmetric, transitive and consistent, and \`x.equals(null)\` must return false.
- Equal hash codes don't imply equality; collisions are normal.`,
    questions: [
      {
        id: 'java-equals-hashcode-1',
        type: 'mcq',
        prompt:
          'A class overrides equals but not hashCode. What happens when you put instances in a HashSet?',
        options: [
          'Equal objects may be stored twice, and contains() may return false',
          'Compile error',
          'HashSet falls back to equals(), so it works',
          'add() throws a RuntimeException',
        ],
        answer: 0,
        explanation:
          'Object.hashCode is identity-based, so two equal objects usually land in different buckets and HashSet never compares them with equals.',
      },
      {
        id: 'java-equals-hashcode-2',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `class User {
    String email;
    @Override public boolean equals(Object o) {
        return o instanceof User u && u.email.equals(email);
    }
    @Override public int hashCode() { return email.hashCode(); }
}

Set<User> users = new HashSet<>();
User u = new User();
u.email = "a@x.com";
users.add(u);
u.email = "b@x.com";
System.out.println(users.contains(u));`,
        options: ['false', 'true', 'ConcurrentModificationException', 'NullPointerException'],
        answer: 0,
        explanation:
          'The hash changed after insertion, so contains() looks in a different bucket from the one the object is stored in. Keep fields used by hashCode immutable.',
      },
      {
        id: 'java-equals-hashcode-3',
        type: 'mcq',
        prompt: 'Which statement about the equals/hashCode contract is true?',
        options: [
          'If equals returns true, the hash codes must be equal',
          'If the hash codes are equal, equals must return true',
          'hashCode must be unique for every object',
          'equals may throw NullPointerException when passed null',
        ],
        answer: 0,
        explanation:
          'Equal objects need equal hashes. The reverse is not required: different objects may share a hash (a collision). equals(null) must return false.',
      },
    ],
  },
  {
    id: 'java-records',
    title: 'Records',
    summary: 'Immutable data carriers and their limits',
    body: `Records are transparent carriers for immutable data. The compiler generates the canonical constructor, \`private final\` fields, accessors (\`pence()\`, not \`getPence()\`), \`equals\`, \`hashCode\` and \`toString\`.

\`\`\`java
record Money(long pence, String currency) {
    Money {                       // compact constructor
        if (pence < 0) throw new IllegalArgumentException("negative");
        currency = currency.toUpperCase();
    }
    Money plus(Money other) {
        return new Money(pence + other.pence, currency);
    }
}
\`\`\`

- The compact constructor works on the parameters; the fields are assigned automatically at its end. That's where you validate and normalise.
- Records are implicitly \`final\` and can't extend a class (they extend \`java.lang.Record\`), but they can implement interfaces.
- You can add static fields, static and instance methods, and nested types, but **no extra instance fields**.
- Immutability is shallow: \`record Team(List<String> names)\` still exposes a mutable list. Copy it with \`names = List.copyOf(names);\`.`,
    questions: [
      {
        id: 'java-records-1',
        type: 'mcq',
        prompt: 'Which of these can a record declare?',
        options: [
          'A static factory method',
          'An extra private instance field',
          'A superclass with extends',
          'A non-final field for one of its components',
        ],
        answer: 0,
        explanation:
          'Records may add static members and methods, but no instance fields beyond their components, and they always extend java.lang.Record.',
      },
      {
        id: 'java-records-2',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `record P(int x, int y) {}

var a = new P(1, 2);
var b = new P(1, 2);
System.out.println(a == b);
System.out.println(a.equals(b) + " " + a);`,
        options: [
          'false\ntrue P[x=1, y=2]',
          'true\ntrue P[x=1, y=2]',
          'false\nfalse P@1b6d3586',
          'false\ntrue P(1, 2)',
        ],
        answer: 0,
        explanation:
          'Two separate objects, so == is false. The generated equals compares components, and toString has the form Name[component=value, …].',
      },
      {
        id: 'java-records-3',
        type: 'spot_bug',
        prompt: "What's the problem with Team?",
        code: `record Team(String name, List<String> members) {
    Team {
        Objects.requireNonNull(name);
    }
}

var list = new ArrayList<>(List.of("Ana"));
var team = new Team("Crew", list);
list.add("Ben");`,
        options: [
          "team.members() now contains Ben: the record holds the caller's mutable list",
          "Compact constructors can't call methods",
          "Records can't have List components",
          'It needs this.name = name; in the compact constructor',
        ],
        answer: 0,
        explanation:
          'Records are only shallowly immutable. Add members = List.copyOf(members); in the compact constructor.',
      },
    ],
  },
  {
    id: 'java-sealed-switch',
    title: 'Sealed types and switch patterns',
    summary: 'Closed hierarchies the compiler can check',
    body: `A sealed interface or class lists exactly which types may extend it. Combined with records and pattern matching for \`switch\` (Java 21), the compiler can check that every case is handled.

\`\`\`java
sealed interface Shape permits Circle, Square, Rect {}
record Circle(double r) implements Shape {}
record Square(double side) implements Shape {}
record Rect(double w, double h) implements Shape {}

static double area(Shape s) {
    return switch (s) {
        case Circle c -> Math.PI * c.r() * c.r();
        case Square sq -> sq.side() * sq.side();
        case Rect(double w, double h) -> w * h;   // record pattern
    };
}
\`\`\`

- No \`default\` needed: the switch is **exhaustive**. Add a \`Triangle\` to \`permits\` and every such switch stops compiling until it's handled. That's the point.
- Permitted subclasses must be \`final\`, \`sealed\` or \`non-sealed\`. Records are implicitly final.
- Guards refine a case: \`case Circle c when c.r() == 0 -> 0;\`. Put specific cases first; a case dominated by an earlier one is a compile error.
- A pattern \`switch\` throws \`NullPointerException\` on null unless you write \`case null\`.`,
    questions: [
      {
        id: 'java-sealed-switch-1',
        type: 'mcq',
        prompt:
          'You add record Triangle(...) implements Shape and list it in permits. What happens to the area() switch?',
        options: [
          'It stops compiling until Triangle is handled',
          'It compiles and returns 0 for triangles',
          'It throws MatchException for triangles at runtime',
          'It falls through to the last case',
        ],
        answer: 0,
        explanation:
          'Exhaustiveness is checked at compile time, so the switch without a default no longer covers every permitted type.',
      },
      {
        id: 'java-sealed-switch-2',
        type: 'spot_bug',
        prompt: "Why doesn't this compile?",
        code: `static String describe(Object o) {
    return switch (o) {
        case CharSequence cs -> "text";
        case String s -> "string";
        default -> "other";
    };
}`,
        options: [
          'case String is dominated by case CharSequence above it',
          "switch can't match on Object",
          'default must come first',
          'The pattern variables cs and s are unused',
        ],
        answer: 0,
        explanation:
          'Every String is a CharSequence, so the String case could never be reached. Swap the two cases.',
      },
      {
        id: 'java-sealed-switch-3',
        type: 'mcq',
        prompt: 'A permitted subclass of a sealed class must be declared…',
        options: ['final, sealed or non-sealed', 'abstract', 'as a record', 'in the same file'],
        answer: 0,
        explanation:
          'It must state how it continues the hierarchy. It must also be in the same module (or the same package, without modules); the same file only matters when permits is left out.',
      },
    ],
  },
  {
    id: 'java-generics-pecs',
    title: 'Generics: invariance and wildcards',
    summary: 'Why List<Integer> is not a List<Number>, and PECS',
    body: `Generic types are invariant: a \`List<Integer>\` is **not** a \`List<Number>\`, even though \`Integer\` is a \`Number\`. If it were, you could add a \`Double\` to a list of integers.

\`\`\`java
List<Integer> ints = new ArrayList<>(List.of(1));
List<Number> nums = ints;          // compile error
List<? extends Number> ro = ints;  // fine: read as Number
Number n = ro.get(0);
ro.add(2);                         // compile error: can't add
\`\`\`

**PECS: Producer \`extends\`, Consumer \`super\`.**

- You read items out of it (it produces): \`? extends T\`.
- You put items into it (it consumes): \`? super T\`.

\`\`\`java
static <T> void copy(List<? super T> dest, List<? extends T> src) {
    for (T item : src) dest.add(item);
}
\`\`\`

- \`Comparable<? super T>\` in signatures like \`Collections.sort\` lets a type use a comparison inherited from its superclass.
- Arrays are covariant (\`Integer[]\` is an \`Object[]\`) and check at runtime: storing the wrong type throws \`ArrayStoreException\`.`,
    questions: [
      {
        id: 'java-generics-pecs-1',
        type: 'mcq',
        prompt:
          'Which signature lets sum(numbers) accept both a List<Integer> and a List<Double>, only reading from it?',
        options: [
          'double sum(List<? extends Number> numbers)',
          'double sum(List<Number> numbers)',
          'double sum(List<? super Number> numbers)',
          'double sum(List<Object> numbers)',
        ],
        answer: 0,
        explanation: 'The list produces Numbers for you to read: producer extends.',
      },
      {
        id: 'java-generics-pecs-2',
        type: 'mcq',
        prompt: 'Given List<? super Integer> list, which line compiles?',
        options: [
          'list.add(42);',
          'Integer i = list.get(0);',
          'list.add(4.2);',
          'Number n = list.get(0);',
        ],
        answer: 0,
        explanation:
          'You can add Integers to it. Reading only gives you Object, because the list might be a List<Object>.',
      },
      {
        id: 'java-generics-pecs-3',
        type: 'predict_output',
        prompt: 'What happens?',
        code: `Object[] items = new Integer[2];
items[0] = 1;
items[1] = "two";
System.out.println(items.length);`,
        options: [
          'ArrayStoreException at runtime',
          'Prints 2',
          'Compile error on line 3',
          'ClassCastException at runtime',
        ],
        answer: 0,
        explanation:
          "Arrays know their real component type at runtime. The compiler allows the assignment because the array's declared type is Object[].",
      },
    ],
  },
  {
    id: 'java-type-erasure',
    title: 'Type erasure',
    summary: 'What generics leave behind at runtime',
    body: `Generics exist at compile time. The compiler checks types, inserts casts, then **erases** type arguments: at runtime a \`List<String>\` and a \`List<Integer>\` are both just \`List\`.

Consequences:

- \`new T()\`, \`new T[10]\` and \`x instanceof List<String>\` don't compile. Pass a \`Class<T>\` or a \`Supplier<T>\` instead.
- You can't overload on type arguments alone: \`f(List<String>)\` and \`f(List<Integer>)\` clash ("same erasure").
- Static fields are shared by every parameterisation: there's one \`Box.count\`, not one per \`Box<String>\`.
- Raw types switch the checks off and cause heap pollution:

\`\`\`java
List<String> names = new ArrayList<>();
List raw = names;          // raw type: only a warning
raw.add(42);               // compiles
String s = names.get(0);   // ClassCastException here, far from the bug
\`\`\`

- The compiler adds **bridge methods** so overriding still works after erasure (e.g. \`compareTo(Object)\` calling \`compareTo(Money)\`).

Some generic information does survive in class metadata (superclass type arguments, field and method signatures). That's how Jackson's \`new TypeReference<List<Foo>>() {}\` works.`,
    questions: [
      {
        id: 'java-type-erasure-1',
        type: 'mcq',
        prompt: "Why doesn't static <T> T[] make(int n) { return new T[n]; } compile?",
        options: [
          "T is erased, so the array's runtime component type is unknown",
          "Arrays can't be returned from static methods",
          "Generic methods can't create objects",
          'n must be a compile-time constant',
        ],
        answer: 0,
        explanation:
          'Arrays need their component type at runtime and T has been erased. Use Array.newInstance with a Class<T>, or a List<T>.',
      },
      {
        id: 'java-type-erasure-2',
        type: 'spot_bug',
        prompt: "Why doesn't this compile?",
        code: `class Repo {
    void save(List<User> users) { }
    void save(List<Order> orders) { }
}`,
        options: [
          'Both methods have the same erasure: save(List)',
          'User and Order must share an interface',
          'Overloads need different return types',
          'List is an interface',
        ],
        answer: 0,
        explanation:
          'After erasure the two signatures are identical. Give them different names (saveUsers, saveOrders).',
      },
      {
        id: 'java-type-erasure-3',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `List<String> a = new ArrayList<>();
List<Integer> b = new ArrayList<>();
System.out.println(a.getClass() == b.getClass());`,
        options: ['true', 'false', 'Compile error', 'It depends on the JVM'],
        answer: 0,
        explanation:
          'Both are plain java.util.ArrayList at runtime: the type arguments are erased.',
      },
    ],
  },
  {
    id: 'java-optional',
    title: 'Using Optional well',
    summary: 'A return type for "maybe no result"',
    body: `\`Optional<T>\` is a return type that says "there may be no result". It's meant for method returns, not fields, parameters or collections.

\`\`\`java
Optional<User> findByEmail(String email) { ... }

String name = repo.findByEmail(email)
    .map(User::displayName)
    .filter(n -> !n.isBlank())
    .orElse("Guest");
\`\`\`

- \`orElse(x)\` **always evaluates** \`x\`, even when a value is present. Use \`orElseGet(() -> expensive())\` for anything costly.
- \`orElseThrow()\` (Java 10+) is the clear way to say "it must be there".
- Avoid \`isPresent()\` + \`get()\` pairs: that's a null check with extra steps. \`map\`, \`flatMap\` and \`ifPresentOrElse\` read better.
- Never return \`null\` from a method declared to return \`Optional\`.
- Don't wrap collections: return an empty list, not \`Optional<List<T>>\`.
- \`OptionalInt\` and friends avoid boxing, e.g. from \`IntStream.max()\`.`,
    questions: [
      {
        id: 'java-optional-1',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `static String load() {
    System.out.print("load ");
    return "db";
}

String v = Optional.of("cache").orElse(load());
System.out.println(v);`,
        options: ['load cache', 'cache', 'load db', 'db'],
        answer: 0,
        explanation:
          "orElse's argument is evaluated before the call, even though the value isn't used. orElseGet(() -> load()) would skip it.",
      },
      {
        id: 'java-optional-2',
        type: 'mcq',
        prompt: 'Where is Optional intended to be used?',
        options: [
          'As a method return type when there may be no result',
          'As the type of a nullable field',
          'As a parameter type for optional arguments',
          'Inside collections instead of nulls',
        ],
        answer: 0,
        explanation:
          "It was designed as a return type. Optional fields and parameters add allocation and awkwardness without much safety, and Optional isn't Serializable.",
      },
      {
        id: 'java-optional-3',
        type: 'mcq',
        prompt:
          'user is an Optional<User>, and User.address() returns Optional<Address>. Which gives an Optional<Address>?',
        options: [
          'user.flatMap(User::address)',
          'user.map(User::address)',
          'user.filter(User::address)',
          'user.or(User::address)',
        ],
        answer: 0,
        explanation: 'map would give Optional<Optional<Address>>; flatMap flattens it.',
      },
    ],
  },
  {
    id: 'java-streams-laziness',
    title: 'Streams are lazy',
    summary: 'When stream operations actually run',
    body: `Intermediate operations (\`filter\`, \`map\`, \`sorted\`…) don't run until a terminal operation (\`collect\`, \`forEach\`, \`findFirst\`…) pulls elements through. Each element flows through the whole pipeline before the next one starts.

\`\`\`java
Stream.of("a", "bb", "ccc")
    .filter(s -> { System.out.println("filter " + s); return s.length() > 1; })
    .map(s -> { System.out.println("map " + s); return s.toUpperCase(); })
    .findFirst();
// filter a
// filter bb
// map bb
\`\`\`

- Short-circuiting operations (\`findFirst\`, \`anyMatch\`, \`limit\`) stop as soon as they can, so "ccc" is never touched.
- Without a terminal operation nothing runs, including side effects in \`peek\`.
- Stateful operations like \`sorted\` and \`distinct\` must see every element before passing any on.
- A stream can be used once; a second terminal operation throws \`IllegalStateException\`.
- Keep lambdas free of side effects: \`collect\` rather than \`forEach\` adding to an outside list, which breaks with \`parallel()\`.`,
    questions: [
      {
        id: 'java-streams-laziness-1',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `Stream.of(1, 2, 3, 4)
    .peek(n -> System.out.print(n + " "))
    .filter(n -> n % 2 == 0);
System.out.print("done");`,
        options: ['done', '1 2 3 4 done', '2 4 done', '1 2 done'],
        answer: 0,
        explanation: 'There is no terminal operation, so the pipeline never runs.',
      },
      {
        id: 'java-streams-laziness-2',
        type: 'predict_output',
        prompt: 'What happens?',
        code: `var s = Stream.of(1, 2, 3);
System.out.println(s.count());
System.out.println(s.count());`,
        options: [
          'Prints 3, then throws IllegalStateException',
          'Prints 3 twice',
          'Prints 3, then 0',
          'Compile error',
        ],
        answer: 0,
        explanation:
          'A stream can only be consumed once. Keep the source (or a Supplier<Stream<T>>) to stream it again.',
      },
      {
        id: 'java-streams-laziness-3',
        type: 'predict_output',
        prompt: 'What happens?',
        code: `int n = Stream.iterate(1, i -> i * 2)
    .filter(i -> i > 100)
    .findFirst()
    .get();
System.out.println(n);`,
        options: ['Prints 128', 'Runs forever: iterate is infinite', 'Prints 64', 'Prints 256'],
        answer: 0,
        explanation:
          'The stream is infinite, but findFirst short-circuits: elements are generated one at a time until 128 passes the filter.',
      },
    ],
  },
  {
    id: 'java-collectors',
    title: 'Collectors: grouping and toMap',
    summary: 'groupingBy, partitioningBy and the toMap traps',
    body: `\`\`\`java
record Sale(String region, String rep, long pence) {}

Map<String, Long> totalByRegion = sales.stream()
    .collect(Collectors.groupingBy(Sale::region,
             Collectors.summingLong(Sale::pence)));

Map<String, List<String>> repsByRegion = sales.stream()
    .collect(Collectors.groupingBy(Sale::region,
             Collectors.mapping(Sale::rep, Collectors.toList())));
\`\`\`

- \`groupingBy\` returns a \`HashMap\` by default, with no order. Pass a map factory for one: \`groupingBy(Sale::region, TreeMap::new, counting())\`.
- \`partitioningBy(predicate)\` always returns both a \`true\` and a \`false\` key.
- **\`toMap\` throws \`IllegalStateException\` on a duplicate key.** Give it a merge function: \`toMap(Sale::rep, Sale::pence, Long::sum)\`.
- \`toMap\` also throws \`NullPointerException\` for a null value.
- \`Collectors.toList()\` makes no promise about mutability; \`Stream.toList()\` (Java 16+) returns an unmodifiable list.
- \`Collectors.teeing\` (Java 12+) combines two collectors in one pass, e.g. min and max.`,
    questions: [
      {
        id: 'java-collectors-1',
        type: 'predict_output',
        prompt: 'What happens?',
        code: `record Person(String city, String name) {}

var people = List.of(new Person("Leeds", "Ana"),
                     new Person("Leeds", "Ben"));
Map<String, String> byCity = people.stream()
    .collect(Collectors.toMap(Person::city, Person::name));`,
        options: [
          'IllegalStateException: duplicate key',
          'byCity is {Leeds=Ben}: the last one wins',
          'byCity is {Leeds=Ana}: the first one wins',
          'Compile error',
        ],
        answer: 0,
        explanation:
          'Without a merge function, toMap refuses duplicate keys. Use toMap(Person::city, Person::name, (a, b) -> a + ", " + b) or groupingBy.',
      },
      {
        id: 'java-collectors-2',
        type: 'mcq',
        prompt: 'Which collector counts people per city, with cities in alphabetical order?',
        options: [
          'groupingBy(Person::city, TreeMap::new, counting())',
          'groupingBy(Person::city, counting())',
          'partitioningBy(Person::city, counting())',
          'toMap(Person::city, p -> 1L)',
        ],
        answer: 0,
        explanation:
          'The map factory TreeMap::new keeps keys sorted. The default HashMap has no order, and toMap without a merge function fails on duplicates.',
      },
      {
        id: 'java-collectors-3',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `Map<Boolean, List<Integer>> parts = Stream.of(2, 4, 6)
    .collect(Collectors.partitioningBy(n -> n % 2 != 0));
System.out.println(parts);`,
        options: ['{false=[2, 4, 6], true=[]}', '{false=[2, 4, 6]}', '{true=[]}', '{}'],
        answer: 0,
        explanation: 'partitioningBy always has both keys, even when one side is empty.',
      },
    ],
  },
  {
    id: 'java-unmodifiable-collections',
    title: 'Unmodifiable collections',
    summary: 'Views, copies and List.of',
    body: `Three things that look alike but behave differently:

\`\`\`java
List<String> source = new ArrayList<>(List.of("a", "b"));

List<String> view = Collections.unmodifiableList(source); // read-only VIEW
List<String> copy = List.copyOf(source);                  // unmodifiable COPY
List<String> literal = List.of("a", "b");                 // unmodifiable

source.add("c");
view.size();  // 3: the view sees the change
copy.size();  // 2
\`\`\`

- \`List.of\`, \`Set.of\`, \`Map.of\` and \`copyOf\` reject \`null\` elements with \`NullPointerException\`. Even \`List.of(...).contains(null)\` throws.
- \`Set.of("a", "a")\`, and \`Map.of\` with a repeated key, throw \`IllegalArgumentException\`.
- The iteration order of \`Set.of\` and \`Map.of\` is unspecified and can change between runs.
- \`Arrays.asList\` is fixed-size but **not** unmodifiable: \`set\` works and writes through to the array; \`add\` throws.
- Mutating any unmodifiable collection throws \`UnsupportedOperationException\`. The elements themselves may still be mutable.`,
    questions: [
      {
        id: 'java-unmodifiable-collections-1',
        type: 'predict_output',
        prompt: 'What does this print?',
        code: `var source = new ArrayList<>(List.of(1, 2));
var view = Collections.unmodifiableList(source);
var copy = List.copyOf(source);
source.add(3);
System.out.println(view.size() + " " + copy.size());`,
        options: ['3 2', '2 2', '3 3', 'UnsupportedOperationException'],
        answer: 0,
        explanation:
          'unmodifiableList is a view over the original, so it sees the new element. copyOf made a snapshot.',
      },
      {
        id: 'java-unmodifiable-collections-2',
        type: 'predict_output',
        prompt: 'What happens?',
        code: `String[] arr = {"x", "y"};
List<String> list = Arrays.asList(arr);
list.set(0, "z");
System.out.println(arr[0]);
list.add("w");`,
        options: [
          'Prints z, then add throws UnsupportedOperationException',
          'Prints x, then add works',
          'set throws UnsupportedOperationException',
          'Prints z, then add works',
        ],
        answer: 0,
        explanation:
          'Arrays.asList is backed by the array: set writes through, but the size is fixed, so add and remove throw.',
      },
      {
        id: 'java-unmodifiable-collections-3',
        type: 'mcq',
        prompt: 'What does Set.of("a", "b", "a") do?',
        options: [
          'Throws IllegalArgumentException',
          'Returns [a, b]',
          'Returns [a, b, a]',
          'Throws NullPointerException',
        ],
        answer: 0,
        explanation:
          'The of factories treat duplicates as a programming error. To de-duplicate, use new HashSet<>(List.of(...)) or Set.copyOf(list).',
      },
    ],
  },
  {
    id: 'java-hashmap-internals',
    title: 'How HashMap works',
    summary: 'Buckets, resizing, trees and ordered alternatives',
    body: `A \`HashMap\` is an array of buckets. To find a key it takes \`key.hashCode()\`, mixes in the high bits (\`h ^ (h >>> 16)\`), and uses the low bits as the index; the table size is always a power of two.

- Keys with the same index share a bucket as a linked list. When a bucket reaches **8** entries (and the table has at least 64 buckets), it turns into a red-black tree, so heavy collisions cost O(log n), not O(n).
- When the size exceeds capacity × load factor (by default 16 × 0.75 = 12), the table doubles and entries are redistributed.
- \`new HashMap<>(1000)\` sets the capacity, not the expected size, so it can still resize before holding 1000 entries. \`HashMap.newHashMap(1000)\` (Java 19+) accounts for the load factor.
- \`HashMap\` allows one \`null\` key and \`null\` values; \`ConcurrentHashMap\` and \`Map.of\` allow neither.
- Iteration order is not insertion order. Use \`LinkedHashMap\` for insertion (or access) order, \`TreeMap\` for sorted keys.

\`\`\`java
// An LRU cache: access order plus an eviction rule
class Lru<K, V> extends LinkedHashMap<K, V> {
    private final int max;
    Lru(int max) { super(16, 0.75f, true); this.max = max; }
    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > max;
    }
}
\`\`\``,
    questions: [
      {
        id: 'java-hashmap-internals-1',
        type: 'mcq',
        prompt: 'With default settings, when does new HashMap<>() first resize?',
        options: [
          'When it grows past 12 entries',
          'When it holds 16 entries',
          'When one bucket has 8 entries',
          'Never: it uses trees instead',
        ],
        answer: 0,
        explanation:
          'Capacity 16 × load factor 0.75 = 12. Adding the 13th entry doubles the table to 32 buckets.',
      },
      {
        id: 'java-hashmap-internals-2',
        type: 'mcq',
        prompt: 'Why does HashMap (Java 8+) turn a crowded bucket into a tree?',
        options: [
          'So lookups among many colliding keys cost O(log n) instead of O(n)',
          'To keep keys sorted',
          'To save memory',
          'To make iteration order predictable',
        ],
        answer: 0,
        explanation:
          'It limits the damage from poor hash functions, and from attackers sending many keys with the same hash.',
      },
      {
        id: 'java-hashmap-internals-3',
        type: 'mcq',
        prompt: 'Which map keeps entries in insertion order?',
        options: ['LinkedHashMap', 'HashMap', 'TreeMap', 'ConcurrentHashMap'],
        answer: 0,
        explanation:
          'LinkedHashMap threads a linked list through its entries. Constructed with accessOrder = true, it orders by most recent access instead.',
      },
    ],
  },
];
