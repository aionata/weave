# Visitor Pattern

## Problem
You need to perform operations on objects in an object structure. Adding new operations requires changing all classes. You want to add operations without modifying the classes.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Visitor | Interface | Declares visit operation for each ConcreteElement class |
| ConcreteVisitor | Implementation | Implements operations for each element type |
| Element | Interface | Declares accept operation that takes a Visitor |
| ConcreteElement | Visitable | Implements accept, typically calls visitor.visit(this) |
| ObjectStructure | Container | Can enumerate its elements, may provide high-level interface for visitor |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- An object structure contains many classes with differing interfaces, and you want to perform operations depending on concrete classes
- Many distinct and unrelated operations need to be performed on objects, and you want to avoid polluting their classes
- The classes defining the object structure rarely change, but you often want to add new operations

## Key Principles
- **Separation of algorithm from object structure** — operations live in visitors
- **Easy to add new operations** — just add a new visitor
- **Hard to add new element types** — all visitors must be updated
- **Double dispatch** — operation depends on both visitor and element types
- **Accumulating state** — visitor can accumulate state as it traverses
