# Factory Method Pattern

## Problem
You need to create objects but want to defer the decision of which concrete class to instantiate to subclasses. Direct instantiation couples code to specific implementations.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| Creator | Abstract class/interface | Declares the factory method that returns a Product |
| ConcreteCreator | Subclass | Overrides factory method to return a ConcreteProduct |
| Product | Abstract class/interface | Defines the interface for objects the factory creates |
| ConcreteProduct | Implementation | Implements the Product interface |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- A class cannot anticipate the type of objects it needs to create
- A class wants its subclasses to specify the objects it creates
- You want to localize the knowledge of which helper class to instantiate
- You need to decouple object creation from usage

## Key Principles
- **Program to an interface** — clients work with the Product interface, not concrete classes
- **Defer instantiation** — subclasses decide which concrete class to create
- **Single Responsibility** — creation logic is isolated in factory methods
- **Open/Closed** — new product types can be added without modifying existing code
