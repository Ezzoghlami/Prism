# Contributing to PRISM

Thank you for contributing to PRISM. This is a collaborative academic project, so clear communication and small, reviewable changes matter.

## Before you start

1. Check the existing issues and pull requests to avoid duplicate work.
2. Discuss large changes with the team before implementation.
3. Never commit credentials, private keys, personal data, database exports or local machine configuration.
4. Keep changes focused. Avoid mixing unrelated refactoring, features and documentation in one pull request.

## Branching

Use descriptive branch names, for example:

- `feat/short-feature-name`
- `fix/short-bug-description`
- `docs/documentation-topic`
- `chore/maintenance-task`

Do not push directly to the shared default branch unless the team has explicitly agreed to do so.

## Pull request checklist

Before requesting review:

- [ ] Explain the problem and the proposed change.
- [ ] Identify the affected application or service.
- [ ] Include screenshots for visible frontend changes, where useful.
- [ ] Add or update tests when behavior changes.
- [ ] Run the relevant build or tests and report the actual result.
- [ ] Document required configuration changes without including secret values.
- [ ] Check that no credentials, personal data or generated artifacts are included.
- [ ] Mention known limitations and follow-up work.

## Commit messages

Prefer concise, descriptive messages:

- `feat: add course progress view`
- `fix: handle expired access token`
- `docs: clarify local setup`
- `test: cover report generation`

## Reviews

Be respectful and specific. Review correctness, security, maintainability and user impact. Do not approve a change solely because it compiles; verify the behavior relevant to the change.

## Reporting issues

Use the repository issue templates. Include reproducible steps, expected behavior, actual behavior and relevant logs with secrets and personal data removed.
