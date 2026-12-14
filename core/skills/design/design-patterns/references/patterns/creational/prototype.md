# Prototype Pattern

## Problem
You need to create objects that are copies of existing objects, especially when object creation is expensive or complex. You want to avoid subclassing just to configure object creation.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Prototype | Interface | Declares the clone method |
| ConcretePrototype | Implementation | Implements clone to copy itself |
| Client | Consumer | Creates new objects by asking prototypes to clone themselves |
| Registry (optional) | Storage | Maintains a collection of available prototypes |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- Classes to instantiate are specified at runtime (e.g., dynamic loading)
- You want to avoid building a class hierarchy of factories parallel to products
- Instances of a class can have only a few different combinations of state
- Cloning is more convenient than creating and initializing from scratch
- Objects have complex initialization that you want to reuse

## Key Principles
- **Clone over construct** — new objects are created by copying, not constructing
- **Hide concrete classes** — clients work with the prototype interface
- **Reduced subclassing** — avoid factory class hierarchies
- **Deep vs shallow copy** — understand what needs to be copied and what can be shared
