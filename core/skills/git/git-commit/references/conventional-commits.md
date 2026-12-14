## Conventional Commits Format

Subject line format: `<type>(<optional scope>): <description>`

### Types

- `feat`: A new feature
- `fix`: A bug fix
- `docs`: Documentation only changes
- `style`: Changes that do not affect the meaning of the code (white-space, formatting)
- `refactor`: A code change that neither fixes a bug nor adds a feature
- `perf`: A code change that improves performance
- `test`: Adding missing tests or correcting existing tests
- `build`: Changes that affect the build system or external dependencies
- `ci`: Changes to CI configuration files and scripts
- `chore`: Other changes that don't modify src or test files
- `revert`: Reverts a previous commit

### Subject Line Rules

1. **Separate subject from body with a blank line**
2. **Limit the subject line to 50 characters** (type prefix doesn't count, but keep full line under 72)
3. **Do not capitalize the first letter of the description** (after the colon — keep it lowercase)
4. **Do not end the subject line with a period**
5. **Use the imperative mood** — "add feature" not "added feature" or "adds feature"
6. **Wrap the body at 72 characters**
7. **Use the body to explain WHAT and WHY, not HOW** — the code shows how

### Body Guidelines

- If the change is non-trivial, include a body
- Explain the motivation for the change
- Contrast the new behavior with the previous behavior
- Reference related issues or tickets if applicable (e.g., "Fixes #123" or "Relates to #456")
