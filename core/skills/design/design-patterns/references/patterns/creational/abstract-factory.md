# Abstract Factory Pattern

## Problem
You need to create families of related objects that must work together, without specifying their concrete classes. Mixing objects from different families would cause errors.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| AbstractFactory | Interface | Declares creation methods for each product type in the family |
| ConcreteFactory | Implementation | Creates products belonging to a single family |
| AbstractProduct | Interface | Declares interface for a type of product |
| ConcreteProduct | Implementation | Implements product interface for a specific family |
| Client | Consumer | Uses only AbstractFactory and AbstractProduct interfaces |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- A system should be independent of how its products are created and composed
- A system must use one of multiple families of products
- Related products are designed to be used together and you need to enforce this constraint
- You want to provide a class library of products, exposing only interfaces

## Key Principles
- **Family consistency** — ensures products from the same family are used together
- **Isolate concrete classes** — clients never create products directly
- **Easy family exchange** — changing the factory changes the entire product family
- **Promotes consistency** — all products in a family share a common theme
