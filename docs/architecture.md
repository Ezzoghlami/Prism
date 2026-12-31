# PRISM Architecture Notes

## Purpose

This document describes the application components visible in the repository and provides a place to record verified deployment details. It separates source-code structure from infrastructure that may be planned or deployed separately.

## Application components

| Component | Repository location | Responsibility |
| --- | --- | --- |
| Angular frontend | `PrismApplicationFront/` | Browser-based LMS interface |
| Spring Boot backend | `PrismApplication/src/` | Main application API and integration layer |
| AI analytics service | `PrismApplication/ai-service/` | FastAPI-based student analytics functionality |
| RAG reporting service | `PrismApplication/lms-rag-report/` | Document indexing, retrieval and report-generation functionality |
| Database integration | Backend configuration and JPA dependencies | Relational persistence through MySQL |

## Application-level flow

1. A user interacts with the Angular frontend.
2. The frontend communicates with the Spring Boot backend.
3. The backend uses persistence and application integrations as required.
4. AI-oriented functionality is provided by the Python service components.

The exact request routes, authentication boundaries, service URLs and data ownership rules should be documented from the running configuration and verified implementation. This overview does not claim that every request follows every path.

## Hybrid-cloud direction

The project description references OpenStack and Microsoft Azure as part of its hybrid-cloud direction. The repository's application source alone is not sufficient evidence of a complete deployed hybrid-cloud topology.

When the infrastructure implementation is ready to document, add:

- OpenStack project/network and compute details.
- Azure resources and their roles.
- Network connectivity method, routing and security controls.
- Kubernetes cluster location, node pools and workload manifests.
- DNS, TLS termination and ingress path.
- CI/CD deployment targets and identity mechanism.
- Backup, recovery, monitoring and alerting design.

Do not publish IP addresses, credentials, private endpoints or sensitive topology details.

## Operational evidence

For each deployed component, record:

| Evidence | What to capture |
| --- | --- |
| Deployment | Environment, date, version/commit and deployment result |
| Health | Health endpoint or equivalent service check |
| Tests | Exact command and pass/fail summary |
| Observability | Relevant metrics, logs and alert examples |
| Security | Authentication, authorization and secret-management verification |
| Recovery | Backup/restore or rollback test evidence |

## Keeping this document accurate

Update this document when architecture changes are merged. Mark items as **planned**, **implemented**, or **verified in deployment** rather than treating those states as interchangeable.
