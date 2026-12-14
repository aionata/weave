# Interpreter Pattern

## Problem
You have a language to interpret, and you can represent statements as an abstract syntax tree. You need to interpret sentences in that language.

## Structure

| Key Element | Role | Responsibility |
|-------------|------|----------------|
| AbstractExpression | Interface | Declares interpret operation |
| TerminalExpression | Leaf | Implements interpret for terminal symbols in the grammar |
| NonterminalExpression | Composite | Implements interpret for grammar rules, contains other expressions |
| Context | Shared state | Contains global information for the interpreter |
| Client | Builder | Builds the abstract syntax tree and invokes interpret |

### Reference implementation
*Add references to your codebase implementations here*

## When to Apply
- The grammar is simple (complex grammars need parser generators)
- Efficiency is not a critical concern
- You want to interpret expressions in a domain-specific language
- You have recurring problems that can be expressed in a simple language

## Key Principles
- **One class per grammar rule** — each rule is a class
- **Easy to change and extend** — adding new expressions is straightforward
- **Composite pattern relationship** — syntax tree is often a composite
- **Context carries state** — shared information flows through context
- **Simple grammars only** — becomes unwieldy for complex languages
