# Security reporting destination status

**Status:** BLOCKED_NO_REPORTING_REPOSITORY  
**Release effect:** public release and publication remain prohibited.

GitHub private vulnerability reporting is the selected preferred mechanism. The maintainer has confirmed that no GitHub advisory repository is currently available. Consequently:

- No reporting URL can be published.
- No harmless advisory delivery test can be performed.
- No maintainer-access verification can be recorded.
- Earlier unverified GitLab wording has been removed from `SECURITY.md`.

## Required closure procedure

1. Create or designate the exact public WEAVE GitHub repository.
2. Enable private vulnerability reporting for that repository.
3. Verify the maintainer/security-team access list.
4. Submit a harmless test advisory and confirm maintainers can receive and view it.
5. Record the repository URL, test date, non-sensitive verification reference, and authorized maintainer role.
6. Publish the exact private reporting instructions in `SECURITY.md` and the README.
7. Update the Track A checklist only after that evidence exists.

Until then, the absence of a repository is an explicit release blocker. It is not treated as an approved limitation, and no substitute email address, URL, or verification result is invented.
