# Strategy Pattern

## Problem
You have a family of algorithms and want to make them interchangeable. Clients should be able to choose algorithms independently of the classes that use them.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Strategy | Interface | Declares interface common to all supported algorithms |
| ConcreteStrategy | Implementation | Implements a specific algorithm using the Strategy interface |
| Context | Host | Maintains reference to Strategy, may provide interface for Strategy to access its data |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- Many related classes differ only in their behavior
- You need different variants of an algorithm
- An algorithm uses data that clients shouldn't know about
- A class defines many behaviors via conditionals — move branches to Strategy classes

## Key Principles
- **Encapsulate what varies** — algorithms are isolated in separate classes
- **Program to an interface** — context works with Strategy interface, not implementations
- **Composition over inheritance** — strategies are composed, not inherited
- **Open/Closed** — new strategies can be added without changing context
- **Runtime flexibility** — algorithm can be selected or changed at runtime
