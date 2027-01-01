# Security policy

## Report a vulnerability

GitHub private vulnerability reporting is enabled: [report a vulnerability](https://github.com/aionata/weave/security/advisories/new). Please do not open a public issue.

Include what you can:

- The affected capability or file, version and host.
- What an attacker could do, and how to reproduce it.
- Logs with secrets and personal data removed.
- A suggested fix, if you have one.

We aim to acknowledge reports within 3 business days and assess them within 7. We will keep you updated and agree a disclosure date with you. We credit reporters who want it.

## What counts

Credential exposure, writing outside the intended folder, command injection, permission escalation, bypassing an approval step or sandbox, compromised dependencies or generated files, and data leaks.

Problems in a coding host or external service should also go to its owner.

## Testing safely

Test only systems and data you own or may use. Use synthetic data, stop once the impact is shown, and do not disrupt services.

## Using WEAVE safely

Capabilities run with your permissions. Review each install preview and any step that writes to an external system, keep tools up to date, and keep secrets out of files, prompts and issues.
