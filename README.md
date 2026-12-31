# PRISM — Hybrid Cloud Learning Management System


# PRISM — Hybrid Cloud Learning Management System

**A hybrid-cloud platform combining application services, cloud infrastructure and AI-powered learning capabilities.**

![Cloud](https://img.shields.io/badge/Cloud-Hybrid-blue?style=flat-square)
![OpenStack](https://img.shields.io/badge/OpenStack-Infrastructure-red?style=flat-square)
![Azure](https://img.shields.io/badge/Azure-Cloud-blue?style=flat-square)
![Kubernetes](https://img.shields.io/badge/Kubernetes-Container_Orchestration-326CE5?style=flat-square)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-Backend-6DB33F?style=flat-square)
![Angular](https://img.shields.io/badge/Angular-Frontend-DD0031?style=flat-square)

---



---

## Overview

**PRISM** is a Hybrid Cloud Learning Management System designed to combine cloud infrastructure, modern application development and AI-assisted learning features.

The project explores how workloads can be distributed across different cloud environments while maintaining secure communication between application components.

Rather than relying on a single cloud provider, PRISM adopts a hybrid architecture integrating **OpenStack and Microsoft Azure**.

## Architecture

The platform separates its frontend and backend workloads across two cloud environments.

```mermaid
flowchart TB
    U["Users"]
    subgraph AZ["Microsoft Azure"]
        FE["Angular Frontend"]
    end

    subgraph OS["OpenStack Environment"]
        T["Secure Communication Tunnel"]
        K["Kubernetes"]
        BE["Spring Boot Backend"]
        DB[("MySQL Database")]
        AI["AI Chatbot / RAG"]
    end

    U --> FE
    FE --> T
    T --> K
    K --> BE
    BE --> DB
    BE --> AI
```

*Conceptual architecture illustrating the main components and communication flow.*

### Main Components

| Component            | Responsibility                                  | Technology            |
| -------------------- | ----------------------------------------------- | --------------------- |
| Frontend             | User interface and learning experience          | Angular               |
| Backend              | Application services and APIs                   | Spring Boot           |
| Cloud infrastructure | Backend hosting and orchestration               | OpenStack, Kubernetes |
| Frontend hosting     | Frontend deployment                             | Microsoft Azure       |
| Database             | Application data persistence                    | MySQL                 |
| AI capabilities      | Conversational and retrieval-augmented features | RAG                   |

## Technology Stack

**Cloud & Infrastructure**

- OpenStack
- Microsoft Azure
- Kubernetes
- Ansible

**Backend**

- Java
- Spring Boot
- REST APIs

**Frontend**

- Angular
- TypeScript

**Database & AI**

- MySQL
- Retrieval-Augmented Generation (RAG)
- AI-powered chatbot

## Engineering Focus

PRISM explores several practical cloud engineering concepts:

- **Hybrid Cloud Architecture:** distributing application components across OpenStack and Azure.
- **Infrastructure Automation:** using Ansible to automate infrastructure-related operations.
- **Container Orchestration:** deploying backend workloads on Kubernetes.
- **Secure Connectivity:** connecting cloud environments through a secure communication tunnel.
- **Application Integration:** connecting frontend, backend and database components.
- **AI Integration:** incorporating conversational and retrieval-augmented capabilities into the learning platform.

## Repository Structure

```text
Prism/
├── PrismApplication/
│   └── Backend application
│
├── PrismApplicationFront/
│   └── Angular frontend
│
└── README.md
```

## Project Objectives

The main objective is to explore the design and implementation of a distributed learning platform while gaining practical experience with:

- Hybrid cloud infrastructure.
- Cloud workload deployment.
- Infrastructure automation.
- Secure inter-environment communication.
- Full-stack application integration.
- AI-powered application features.

## Author

**Mohamed Ezzoghlami**
Cloud Computing Engineering Student — ESPRIT, Tunisia

- GitHub: [@Ezzoghlami](https://github.com/Ezzoghlami)
- LinkedIn: [Mohamed Ezzoghlami](https://www.linkedin.com/in/mohamed-ezzoghlami-69a90a285/)
- Portfolio: [ezzoghlami.github.io](https://ezzoghlami.github.io/)

---

\<p align="center">
&#x20; \<i>Engineering cloud-native and hybrid-cloud solutions.\</i>
\</p>
