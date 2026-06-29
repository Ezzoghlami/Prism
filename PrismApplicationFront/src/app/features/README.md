# Feature Modules

This directory contains the core business logic and UI for the 7 modules of the LMS project. Each developer is assigned to one of these folders.

## Organization for the 7 Developers:

1.  **`user-management/`**: Managed by Developer 1 (Gestion de users)
2.  **`establishment/`**: Managed by Developer 2 (Etablissements)
3.  **`courses/`**: Managed by Developer 3 (Cours)
4.  **`exams/`**: Managed by Developer 4 (Examens)
5.  **`events/`**: Managed by Developer 5 (Events)
6.  **`store/`**: Managed by Developer 6 (Store)
7.  **`internship/`**: Managed by Developer 7 (Internships)

## Best Practices:
-   Each feature should be as self-contained as possible.
-   If you need a shared service, place it in `src/app/services/` or create a `shared/` directory inside your feature if it's local.
-   The role-based routes in `app-routing.module.ts` point to these features.
-   The sidebar handles role-specific navigation automatically.

## How to work:
-   When you finish a component in your feature, it will automatically appear in the **Admin**, **Professor**, and **Student** portals if the routes are configured.
-   If a view needs to look different for a specific role, use `*ngIf="isAdmin"`, `*ngIf="isProf"`, etc., or create sub-components for each role within your feature folder.
