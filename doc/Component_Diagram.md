
# Eduana 2.0 – Component Diagram

| Document Information | Details |
|---|---|
| Project Name | Eduana 2.0 |
| Document ID | EDU-ARCH-002 |
| Version | 1.0 |
| Document Type | Component Design |
| Status | Draft – Pending Source Code Verification |
| Date | December 2026 |

---

# 1. Introduction

## 1.1 Purpose

The purpose of this document is to describe the logical components of Eduana 2.0 and their interactions.

It identifies the major frontend, backend, and external service components and explains their responsibilities.

## 1.2 Scope

This document covers:

- Frontend components
- Backend components
- API communication
- AI integration
- File upload handling
- Real-time communication
- Component dependencies

# 2. Component Architecture Overview

Eduana 2.0 uses a client-server design.

The frontend is developed using React and TypeScript, while the backend uses Node.js and Express.

The system also includes integrations for AI functionality, file uploads, and real-time communication based on the known project dependencies.

# 3. High-Level Component Diagram

```mermaid
flowchart TB
    USER[User]

    subgraph FRONTEND["Frontend Application"]
        UI[User Interface]
        PAGES[Pages and Navigation]
        AUTH[Authentication UI]
        LEARN[Learning Components]
        GAMES[Interactive Activities]
        AIUI[AI Interface]
        API[API Communication]
    end

    subgraph BACKEND["Backend Application"]
        SERVER[Express Server]
        ROUTES[API Routes]
        VALID[Request Validation]
        SERVICES[Application Services]
        FILES[File Upload Handler]
        WS[WebSocket Handler]
        ERR[Error Handler]
    end

    subgraph EXTERNAL["External Integrations"]
        GEMINI[Google Gemini API]
        OTHER[Other Configured Services]
    end

    USER --> UI
    UI --> PAGES
    PAGES --> AUTH
    PAGES --> LEARN
    PAGES --> GAMES
    PAGES --> AIUI

    AUTH --> API
    LEARN --> API
    GAMES --> API
    AIUI --> API

    API -->|HTTP| SERVER
    API <-->|WebSocket where supported| WS

    SERVER --> ROUTES
    ROUTES --> VALID
    VALID --> SERVICES
    SERVICES --> GEMINI
    SERVICES --> OTHER
    ROUTES --> FILES
    ROUTES --> ERR
```

**Important:** This is a logical component model. Component names and connections must be checked against the actual source code before being treated as implemented.

# 4. Frontend Components

## 4.1 User Interface Component

**Responsibility:**
- Display the application interface.
- Present information to users.
- Collect user input.
- Display feedback.

**Input:** User interactions and application state.

**Output:** Visual interface and user actions.

## 4.2 Pages and Navigation Component

**Responsibility:**
- Organize application pages.
- Support navigation between available sections.
- Coordinate page-level components.

## 4.3 Authentication Interface Component

**Responsibility:**
- Display authentication-related forms.
- Collect login or registration information where supported.
- Display authentication results.

**Security note:** Actual authentication and authorization must be enforced by the backend, not merely by hiding frontend components.

## 4.4 Learning Components

**Responsibility:**
- Display available learning content.
- Organize educational information.
- Support relevant learning interactions.

## 4.5 Interactive Activity Components

**Responsibility:**
- Display supported activities.
- Collect user responses.
- Show activity results and feedback where implemented.

## 4.6 AI Interface Component

**Responsibility:**
- Accept user prompts.
- Send supported AI requests.
- Display AI-generated responses.
- Handle loading and error states.

# 5. Backend Components

## 5.1 Express Server

**Responsibility:**
- Initialize the backend application.
- Configure middleware.
- Register supported routes.
- Start the HTTP server.

## 5.2 API Routes

**Responsibility:**
- Define application endpoints.
- Receive client requests.
- Forward requests to appropriate handlers.

## 5.3 Request Validation

**Responsibility:**
- Validate incoming request data.
- Reject invalid input.
- Apply relevant request constraints.

## 5.4 Application Services

**Responsibility:**
- Execute application-specific operations.
- Coordinate external integrations.
- Separate business logic from route handling.

## 5.5 File Upload Handler

**Technology:** Multer is present in the known dependency stack.

**Responsibility:**
- Process multipart upload requests where supported.
- Apply file restrictions.
- Handle upload errors.

## 5.6 WebSocket Handler

**Technology:** `ws` is present in the known dependency stack.

**Responsibility:**
- Manage real-time connections where implemented.
- Process supported messages.
- Handle connection events and failures.

## 5.7 Error Handler

**Responsibility:**
- Process application errors.
- Return consistent error responses.
- Log useful diagnostic information securely.

# 6. External Components

## 6.1 Google Gemini API

**Responsibility:**
- Process supported AI requests.
- Return generated responses.

The backend should communicate with this service using protected server-side credentials.

## 6.2 Other External Services

Other external integrations should be documented individually once they are confirmed in the source code.

# 7. Component Dependency Diagram

```mermaid
flowchart LR
    A[Frontend UI]
    B[API Communication]
    C[Express Routes]
    D[Validation]
    E[Application Services]
    F[Gemini Integration]
    G[File Handler]
    H[WebSocket Handler]
    I[Error Handler]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    C --> G
    B -.-> H
    C --> I
```

# 8. Component Interaction Table

| Source Component | Target Component | Interaction |
|---|---|---|
| User Interface | Pages and Navigation | User interaction |
| Learning Components | API Communication | Data requests |
| AI Interface | API Communication | AI request submission |
| API Communication | Express Server | HTTP requests |
| Express Server | API Routes | Request routing |
| API Routes | Request Validation | Input checking |
| Request Validation | Application Services | Validated input |
| Application Services | Gemini API | AI request |
| API Routes | File Upload Handler | File processing |
| Frontend | WebSocket Handler | Real-time messages, where supported |

# 9. Component Design Principles

The following principles should guide future development:

1. Single Responsibility: Each component should have a clear purpose.
2. Low Coupling: Components should minimize unnecessary dependencies.
3. High Cohesion: Related functionality should remain together.
4. Reusability: Common functionality should be reusable.
5. Separation of Concerns: UI, business logic, and communication should remain organized.
6. Testability: Components should be designed so that important behavior can be tested independently.

# 10. Error Handling Between Components

Component failures should be handled at the appropriate boundary.

| Component | Possible Failure | Expected Handling |
|---|---|---|
| Frontend UI | Rendering error | Display fallback or error state |
| API Communication | Network failure | Display an error and allow recovery |
| Express Server | Unexpected exception | Return a safe error response |
| Request Validation | Invalid data | Reject the request |
| Gemini Integration | Provider unavailable | Return an appropriate service error |
| File Upload Handler | Invalid file | Reject the upload |
| WebSocket Handler | Connection failure | Handle disconnection safely |

# 11. Security Boundaries

The following security boundaries should be maintained:

- Frontend components must not contain private API credentials.
- Backend routes must validate untrusted requests.
- Protected operations must enforce authorization.
- Uploaded files must be handled securely.
- External integrations must use server-side credentials.
- Error responses must not expose secrets or internal implementation details.

# 12. Future Component Improvements

Potential improvements include:

- Separate authentication service.
- Centralized API client.
- Dedicated AI service module.
- Shared validation layer.
- Centralized logging service.
- Automated component-level testing.
- Clearly defined data access layer.

These are proposed improvements, not claims about the current implementation.

# 13. Pending Verification

Before final approval, inspect the source code to confirm:

1. Actual React component names and responsibilities.
2. Actual backend route structure.
3. Existing service modules.
4. AI integration implementation.
5. File upload processing.
6. WebSocket implementation.
7. Error-handling middleware.
8. Existing database or persistence components.

# 14. Conclusion

The component diagram provides a logical breakdown of Eduana 2.0 into manageable software components.

It helps developers understand component responsibilities, dependencies, and communication paths.

This document will support implementation planning, testing, debugging, and future architectural improvements.

---

**End of Document**
