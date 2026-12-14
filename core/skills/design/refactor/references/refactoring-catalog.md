# Refactoring Catalog

A reference guide based on Martin Fowler's refactoring techniques, organized by category.

---

## Composing Methods

### Extract Method
**When:** You have a code fragment that can be grouped together.
**Action:** Turn the fragment into a method with a name that explains its purpose.

```python
# Before
def print_owing(self):
    # print banner
    print("**************************")
    print("***** Customer Owes ******")
    print("**************************")
    # calculate outstanding
    outstanding = sum(order.amount for order in self.orders)
    # print details
    print(f"name: {self.name}")
    print(f"amount: {outstanding}")

# After
def print_owing(self):
    self._print_banner()
    outstanding = self._calculate_outstanding()
    self._print_details(outstanding)
```

### Inline Method
**When:** A method's body is as clear as its name.
**Action:** Put the method's body into the body of its callers and remove the method.

### Extract Variable
**When:** You have a complex expression.
**Action:** Put the result of the expression in a temporary variable with a name that explains its purpose.

```python
# Before
if order.quantity * order.item_price > 1000 and order.customer.country == "US":
    ...

# After
base_price = order.quantity * order.item_price
is_large_us_order = base_price > 1000 and order.customer.country == "US"
if is_large_us_order:
    ...
```

### Inline Temp
**When:** A temp is assigned once with a simple expression and is getting in the way.
**Action:** Replace references to the temp with the expression itself.

### Replace Temp with Query
**When:** A temporary variable holds the result of an expression.
**Action:** Extract the expression into a method and replace all references to the temp with calls to the method.

---

## Moving Features Between Objects

### Move Method
**When:** A method is using more features of another class than the one it's defined on.
**Action:** Create a new method in the class it uses most and move the body there.

### Move Field
**When:** A field is used more by another class than the class on which it's defined.
**Action:** Create a new field in the target class and change all its users.

### Extract Class
**When:** A class is doing work that should be done by two.
**Action:** Create a new class and move the relevant fields and methods.

```python
# Before
class Person:
    def __init__(self):
        self.name = ""
        self.office_area_code = ""
        self.office_number = ""

# After
class Person:
    def __init__(self):
        self.name = ""
        self.telephone = TelephoneNumber()

class TelephoneNumber:
    def __init__(self):
        self.area_code = ""
        self.number = ""
```

### Inline Class
**When:** A class isn't doing very much.
**Action:** Move all its features into another class and delete it.

### Hide Delegate
**When:** A client is calling a delegate class of an object.
**Action:** Create methods on the server to hide the delegate.

```python
# Before
manager = person.department.manager

# After
manager = person.manager  # Person.manager delegates to Department
```

### Remove Middle Man
**When:** A class is doing too much simple delegation.
**Action:** Get the client to call the delegate directly.

---

## Organizing Data

### Replace Magic Number with Symbolic Constant
**When:** You have a literal number with a particular meaning.
**Action:** Create a constant and name it after the meaning.

```python
# Before
if velocity > 9.81 * time:
    ...

# After
GRAVITATIONAL_CONSTANT = 9.81
if velocity > GRAVITATIONAL_CONSTANT * time:
    ...
```

### Encapsulate Field
**When:** There is a public field.
**Action:** Make it private and provide accessors.

### Encapsulate Collection
**When:** A method returns a collection.
**Action:** Return a read-only view and provide add/remove methods.

### Replace Type Code with Class
**When:** A class has a numeric type code that doesn't affect behavior.
**Action:** Replace the number with a new class.

### Replace Type Code with Subclasses
**When:** You have an immutable type code that affects behavior.
**Action:** Replace the type code with subclasses.

### Replace Type Code with State/Strategy
**When:** You have a type code that affects behavior and the type code changes at runtime.
**Action:** Replace the type code with a state object.

---

## Simplifying Conditional Expressions

### Decompose Conditional
**When:** You have a complicated conditional statement.
**Action:** Extract methods from the condition, then-part, and else-part.

```python
# Before
if date < SUMMER_START or date > SUMMER_END:
    charge = quantity * winter_rate + winter_service_charge
else:
    charge = quantity * summer_rate

# After
if is_winter(date):
    charge = winter_charge(quantity)
else:
    charge = summer_charge(quantity)
```

### Consolidate Conditional Expression
**When:** You have a sequence of conditional tests with the same result.
**Action:** Combine them into a single conditional expression and extract it.

```python
# Before
def disability_amount(self):
    if self.seniority < 2:
        return 0
    if self.months_disabled > 12:
        return 0
    if self.is_part_time:
        return 0
    # compute disability amount...

# After
def disability_amount(self):
    if self._is_not_eligible_for_disability():
        return 0
    # compute disability amount...
```

### Consolidate Duplicate Conditional Fragments
**When:** The same code appears in all branches of a conditional expression.
**Action:** Move it outside of the expression.

### Remove Control Flag
**When:** You have a variable acting as a control flag for a series of boolean expressions.
**Action:** Use a break or return instead.

### Replace Nested Conditional with Guard Clauses
**When:** A method has conditional behavior that doesn't make clear the normal path.
**Action:** Use guard clauses for all special cases.

```python
# Before
def get_pay_amount(self):
    if self.is_dead:
        result = dead_amount()
    else:
        if self.is_separated:
            result = separated_amount()
        else:
            if self.is_retired:
                result = retired_amount()
            else:
                result = normal_pay_amount()
    return result

# After
def get_pay_amount(self):
    if self.is_dead:
        return dead_amount()
    if self.is_separated:
        return separated_amount()
    if self.is_retired:
        return retired_amount()
    return normal_pay_amount()
```

### Replace Conditional with Polymorphism
**When:** You have a conditional that chooses different behavior depending on the type of an object.
**Action:** Move each leg of the conditional to an overriding method in a subclass.

### Introduce Null Object
**When:** You have repeated checks for a null value.
**Action:** Replace the null value with a null object.

---

## Making Method Calls Simpler

### Rename Method
**When:** The name of a method doesn't reveal its purpose.
**Action:** Change the name.

### Add Parameter
**When:** A method needs more information from its caller.
**Action:** Add a parameter for the object that can pass this information.

### Remove Parameter
**When:** A parameter is no longer used by the method body.
**Action:** Remove it.

### Separate Query from Modifier
**When:** A method returns a value and also changes the state of an object.
**Action:** Create two methods: one for the query, one for the modification.

```python
# Before
def get_total_outstanding_and_set_ready_for_summaries(self):
    self.ready_for_summaries = True
    return sum(order.amount for order in self.orders)

# After
def get_total_outstanding(self):
    return sum(order.amount for order in self.orders)

def set_ready_for_summaries(self):
    self.ready_for_summaries = True
```

### Parameterize Method
**When:** Several methods do similar things with different values in the method body.
**Action:** Create one method that uses a parameter for the different values.

### Replace Parameter with Explicit Methods
**When:** A method runs different code depending on the values of an enumerated parameter.
**Action:** Create a separate method for each value of the parameter.

### Preserve Whole Object
**When:** You're getting several values from an object and passing them as parameters.
**Action:** Send the whole object instead.

```python
# Before
low = days_temp_range.low
high = days_temp_range.high
within_plan = plan.within_range(low, high)

# After
within_plan = plan.within_range(days_temp_range)
```

### Replace Parameter with Method Call
**When:** An object invokes a method, then passes the result as a parameter for a method.
**Action:** The receiver can invoke the method itself.

### Introduce Parameter Object
**When:** You have a group of parameters that naturally go together.
**Action:** Replace them with an object.

```python
# Before
def amount_invoiced(start_date, end_date): ...
def amount_received(start_date, end_date): ...
def amount_overdue(start_date, end_date): ...

# After
def amount_invoiced(date_range: DateRange): ...
def amount_received(date_range: DateRange): ...
def amount_overdue(date_range: DateRange): ...
```

### Remove Setting Method
**When:** A field should be set at creation time and never altered.
**Action:** Remove the setter.

### Hide Method
**When:** A method isn't used by any other class.
**Action:** Make the method private.

### Replace Constructor with Factory Method
**When:** You want to do more than simple construction when you create an object.
**Action:** Replace the constructor with a factory method.

### Replace Error Code with Exception
**When:** A method returns a special code to indicate an error.
**Action:** Throw an exception instead.

### Replace Exception with Test
**When:** You're throwing an exception on a condition the caller could have checked first.
**Action:** Change the caller to make the test first.

---

## Dealing with Generalization

### Pull Up Field
**When:** Two subclasses have the same field.
**Action:** Move the field to the superclass.

### Pull Up Method
**When:** You have methods with identical results on subclasses.
**Action:** Move them to the superclass.

### Pull Up Constructor Body
**When:** Constructors on subclasses have mostly identical bodies.
**Action:** Create a superclass constructor and call it from subclass constructors.

### Push Down Method
**When:** Behavior on a superclass is relevant only for some subclasses.
**Action:** Move it to those subclasses.

### Push Down Field
**When:** A field is used only by some subclasses.
**Action:** Move the field to those subclasses.

### Extract Subclass
**When:** A class has features that are used only in some instances.
**Action:** Create a subclass for that subset of features.

### Extract Superclass
**When:** Two classes have similar features.
**Action:** Create a superclass and move common features to it.

### Extract Interface
**When:** Several clients use the same subset of a class's interface, or two classes have part of their interfaces in common.
**Action:** Extract the shared subset into an interface.

### Collapse Hierarchy
**When:** A superclass and subclass aren't very different.
**Action:** Merge them together.

### Form Template Method
**When:** Two methods in subclasses perform similar steps in the same order, but the steps are different.
**Action:** Get the steps into methods with the same signature, then pull up the original method.

### Replace Inheritance with Delegation
**When:** A subclass uses only part of a superclass interface or doesn't want to inherit data.
**Action:** Create a field for the superclass, adjust methods to delegate, and remove subclassing.

### Replace Delegation with Inheritance
**When:** You're using delegation and are often writing many simple delegations for the entire interface.
**Action:** Make the delegating class a subclass of the delegate.

---

## Big Refactorings

### Tease Apart Inheritance
**When:** An inheritance hierarchy is doing two jobs at once.
**Action:** Create two hierarchies and use delegation to invoke one from the other.

### Convert Procedural Design to Objects
**When:** You have code written in a procedural style.
**Action:** Turn the data records into objects, break up the behavior, and move the behavior to the objects.

### Separate Domain from Presentation
**When:** You have GUI classes that contain domain logic.
**Action:** Separate the domain logic into separate domain classes.

### Extract Hierarchy
**When:** A class is doing too much work, at least in part through many conditional statements.
**Action:** Create a hierarchy of classes in which each subclass represents a special case.

---

## Code Smells (When to Refactor)

| Smell | Common Refactorings |
|-------|---------------------|
| **Duplicated Code** | Extract Method, Pull Up Method, Form Template Method |
| **Long Method** | Extract Method, Replace Temp with Query, Decompose Conditional |
| **Large Class** | Extract Class, Extract Subclass, Extract Interface |
| **Long Parameter List** | Introduce Parameter Object, Preserve Whole Object, Replace Parameter with Method Call |
| **Divergent Change** | Extract Class |
| **Shotgun Surgery** | Move Method, Move Field, Inline Class |
| **Feature Envy** | Move Method, Extract Method |
| **Data Clumps** | Extract Class, Introduce Parameter Object |
| **Primitive Obsession** | Replace Type Code with Class, Replace Type Code with Subclasses |
| **Switch Statements** | Replace Conditional with Polymorphism, Replace Type Code with Subclasses |
| **Parallel Inheritance Hierarchies** | Move Method, Move Field |
| **Lazy Class** | Inline Class, Collapse Hierarchy |
| **Speculative Generality** | Collapse Hierarchy, Inline Class, Remove Parameter |
| **Temporary Field** | Extract Class, Introduce Null Object |
| **Message Chains** | Hide Delegate, Extract Method, Move Method |
| **Middle Man** | Remove Middle Man, Inline Method |
| **Inappropriate Intimacy** | Move Method, Move Field, Extract Class |
| **Alternative Classes with Different Interfaces** | Rename Method, Extract Superclass |
| **Incomplete Library Class** | Introduce Foreign Method, Introduce Local Extension |
| **Data Class** | Move Method, Encapsulate Field, Encapsulate Collection |
| **Refused Bequest** | Push Down Method, Replace Inheritance with Delegation |
| **Comments** | Extract Method, Rename Method (comments often indicate need for refactoring) |

---

## References

- Fowler, Martin. *Refactoring: Improving the Design of Existing Code* (2nd Edition, 2018)
- [refactoring.com](https://refactoring.com/) - Martin Fowler's refactoring catalog
- [refactoring.guru](https://refactoring.guru/refactoring) - Visual refactoring guide
