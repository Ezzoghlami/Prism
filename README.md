# PRISM — Hybrid Cloud Learning Management System

<p align="center">
  <strong>A modular learning platform combining web application services, cloud-oriented engineering and AI-assisted workflows.</strong>
</p>

<p align="center">
  <img alt="Java" src="https://img.shields.io/badge/Java-17-ED8B00?logo=openjdk&logoColor=white">
  <img alt="Spring Boot" src="https://img.shields.io/badge/Spring%20Boot-3.2.2-6DB33F?logo=springboot&logoColor=white">
  <img alt="Angular" src="https://img.shields.io/badge/Angular-18-DD0031?logo=angular&logoColor=white">
  <img alt="MySQL" src="https://img.shields.io/badge/MySQL-Database-4479A1?logo=mysql&logoColor=white">
  <img alt="Python" src="https://img.shields.io/badge/Python-AI%20services-3776AB?logo=python&logoColor=white">
</p>

---

## Overview

PRISM is a group-developed Learning Management System (LMS). The repository brings together a web frontend, a Spring Boot backend and Python services supporting AI-oriented features.

The project also explores a hybrid-cloud direction involving OpenStack and Microsoft Azure. The architecture diagram below is a **high-level conceptual view**; it should not be interpreted as proof that every infrastructure component or cloud connection is currently deployed.

## Project at a glance

| Area | Technology / implementation |
| --- | --- |
| Web frontend | Angular 18, TypeScript |
| Main API | Java 17, Spring Boot 3.2.2 |
| Persistence | Spring Data JPA, MySQL |
| Authentication foundations | Spring Security, JWT, OAuth2 client |
| AI / analytics service | Python, FastAPI, scikit-learn |
| Retrieval-augmented features | Python RAG service and external model integration |
| Cloud direction | OpenStack and Microsoft Azure |
| Delivery automation | GitHub Actions workflows are present in the repository |

## Architecture overview

```mermaid
flowchart TB
    U[Students / Teachers / Administrators]
    FE[Angular 18 Frontend]
    API[Spring Boot REST API]
    DB[(MySQL)]
    AI[Python AI / Analytics Service]
    RAG[Python RAG Service]
    MODEL[External AI Model Provider]

    U --> FE
    FE --> API
    API --> DB
    API --> AI
    API --> RAG
    RAG --> MODEL
```

This diagram describes the application-level components represented in the repository. Cloud placement, networking, Kubernetes orchestration and production topology depend on the deployment environment and should be documented with deployment evidence when available.

## Repository layout

```text
Prism/
├── PrismApplication/
│   ├── src/                    # Spring Boot backend
│   ├── ai-service/             # Python student analytics service
│   ├── lms-rag-report/         # Retrieval-augmented reporting service
│   ├── scripts/                # Supporting scripts and SQL assets
│   ├── Dockerfile
│   └── pom.xml
├── PrismApplicationFront/      # Angular frontend
└── README.md
```

## Main components

### 1. Angular frontend

The frontend is an Angular application using TypeScript. Its package scripts include development serving, production builds and tests.

### 2. Spring Boot backend

The backend is built with Java 17 and Spring Boot 3.2.2. Its Maven dependencies include web APIs, validation, persistence, security, WebSocket support, mail and OAuth2 client integration.

### 3. Python AI and analytics service

The `PrismApplication/ai-service` directory contains a FastAPI service, model-training and prediction scripts, and a small CSV dataset. The presence of these files documents an analytics component; it does not by itself establish model quality or production readiness.

### 4. RAG reporting service

The `PrismApplication/lms-rag-report` directory contains the RAG service modules for indexing, retrieval, model-provider communication, vector storage and report generation.

## Getting started

The commands below are the standard local development entry points based on the project manifests. A complete end-to-end launch may require database configuration, credentials for enabled integrations and service-specific environment variables.

### Prerequisites

- Java 17
- Maven (or the included Maven Wrapper)
- Node.js and npm compatible with the Angular 18 toolchain
- Python 3
- MySQL, if running the backend against a local database

### Backend

```bash
cd PrismApplication
./mvnw spring-boot:run
```

On Windows PowerShell:

```powershell
cd PrismApplication
.\mvnw.cmd spring-boot:run
```

Configure the database and any required integration settings before starting the backend. Never commit real passwords, API keys, OAuth secrets or JWT signing keys.

### Frontend

```bash
cd PrismApplicationFront
npm ci
npm start
```

Create a production build with:

```bash
npm run build
```

### Python services

The Python service directories contain their own source and dependency definitions where provided. Install dependencies from the relevant service directory and follow that service's entry point/configuration. Do not assume that starting the Spring Boot backend automatically starts the Python services.

## Configuration and security

- Keep credentials outside source control and provide them through environment variables or a local, untracked configuration file.
- Use separate credentials for development and deployment.
- Rotate any credential that has ever been committed to a public repository; deleting it from the latest file does not invalidate it or remove it from Git history.
- Do not put real student data, personal information or production database exports in public fixtures.
- Review the [Security Policy](SECURITY.md) for reporting and response guidance.

## CI/CD

GitHub Actions workflow definitions are located under the application directories:

- `PrismApplication/.github/workflows/`
- `PrismApplicationFront/.github/workflows/`

Workflow presence is not the same as a verified successful pipeline. Check the Actions tab for the latest run results before describing a build or deployment as passing.

## Project status and limitations

PRISM is an evolving academic group project. Features, infrastructure and integrations may have different levels of completion. This README intentionally distinguishes repository components from planned or conceptual deployment architecture.

Before presenting a capability as production-ready, validate it with reproducible evidence such as a successful deployment, automated test results, security review, monitoring output or a documented end-to-end demonstration.

## Contributing

This is a collaborative project. Team members should coordinate changes through branches and pull requests, describe the scope of each change, and include relevant validation evidence. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Team

PRISM is developed collaboratively by an ESPRIT student team.

Add or maintain the complete contributor list here with each member's agreement. GitHub's [contributors page](https://github.com/Ezzoghlami/Prism/graphs/contributors) also reflects commit attribution.

---

<p align="center">
  <sub>PRISM · Academic group project · ESPRIT</sub>
</p>
