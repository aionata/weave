# Observer Pattern

## Problem
You have a one-to-many dependency where when one object changes state, all dependents should be notified automatically. Polling is inefficient, and tight coupling is undesirable.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Subject | Observable | Maintains list of observers, provides attach/detach/notify |
| ConcreteSubject | State holder | Stores state, notifies observers when state changes |
| Observer | Interface | Defines update interface for objects to be notified |
| ConcreteObserver | Subscriber | Maintains reference to ConcreteSubject, implements update |

### Variants
- **Push model** — subject sends detailed change information to observers
- **Pull model** — subject sends minimal notification, observers query for details

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- When a change to one object requires changing others, and you don't know how many
- When an object should notify others without knowing who they are
- When you need to maintain consistency between related objects without tight coupling
- Event handling systems, MVC architectures, reactive programming

## Key Principles
- **Loose coupling** — subject and observers can vary independently
- **Broadcast communication** — subject doesn't need to know concrete observer types
- **Unexpected updates** — observers don't control when they're updated
- **Update ordering** — no guaranteed notification order
- **Memory management** — observers must detach to avoid memory leaks
