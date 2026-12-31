# Security incident response

## Immediate action required

The repository previously contained credentials in a tracked Spring configuration file. Treat every credential that was committed as compromised, even though the current working file has been changed.

1. Rotate/revoke the database password, Gmail app password, GitHub OAuth client secret, JWT signing key, Sightengine secret, Mistral API key, and OpenWeatherMap API key.
2. Review provider usage and access logs for unexpected activity.
3. Update the corresponding deployment environment variables or secret store with the newly issued values. Never paste secret values into GitHub issues, pull requests, chat, or source files.
4. Remove the exposed values from Git history using a coordinated history rewrite (for example, git-filter-repo), then force-push the rewritten branches/tags and ask collaborators to re-clone. Coordinate this with all contributors first. History cleanup does not replace credential rotation.

## Backend environment configuration

The backend now reads configuration from environment variables. At minimum, configure these in the backend runtime:

- `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`
- `JWT_SECRET` (use a cryptographically random value of at least 256 bits)
- `MAIL_USERNAME`, `MAIL_PASSWORD`
- `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` when GitHub OAuth is enabled
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` when Google OAuth is enabled
- `SIGHTENGINE_API_USER`, `SIGHTENGINE_API_SECRET`
- `MISTRAL_API_KEY`
- `OPENWEATHER_API_KEY`

Optional integrations (Stripe and Twilio) should be configured only when enabled. Configure callback URLs and service endpoints for the actual deployment environment. Do not use development credentials in production.

For local development, create an untracked `application-local.properties` beside `application.properties` or export environment variables. This file is ignored by Git.

## Deployment notes

- Backend workflow builds from `PrismApplication` and runs Maven `verify`.
- Frontend workflow builds from `PrismApplicationFront` using the committed npm lockfile.
- Azure OIDC identity values remain GitHub Actions secrets. Confirm they exist and that federated credentials are configured for the repository and branch before relying on deployment.
- The frontend production API URL is still a deployment-specific setting. Replace the current temporary tunnel URL with the stable HTTPS backend URL before production deployment.
