
# Eduana 2.0 – System Architecture Document

| Document Information | Details |
|---|---|
| Project Name | Eduana 2.0 |
| Document ID | EDU-ARCH-001 |
| Version | 1.0 |
| Document Type | System Architecture |
| Status | Draft – Pending Source Code Verification |
| Architecture Style | Client–Server Architecture |
| Frontend | React + TypeScript |
| Build Tool | Vite |
| Backend | Node.js + Express |
| AI Integration | Google Gemini SDK |
| Date | December 2026 |

---

# 1. Introduction

## 1.1 Purpose

This document describes the high-level system architecture of Eduana 2.0.

It explains the major software components, their responsibilities, communication methods, and interactions.

The document provides a technical reference for developers, testers, and future contributors.

## 1.2 Scope

The architecture covers the following areas:

- Frontend application
- Backend server
- API communication
- AI service integration
- File upload handling
- Real-time communication
- Configuration and environment management
- Error handling and security boundaries

## 1.3 Architectural Goals

The architecture aims to achieve:

1. Separation of frontend and backend responsibilities.
2. Modular and maintainable source code.
3. Reusable frontend components.
4. Organized server-side processing.
5. Secure external API integration.
6. Reliable communication between components.
7. Support for future feature expansion.
8. Easier testing and debugging.

# 2. Architecture Overview

Eduana 2.0 follows a client–server architecture.

The React frontend provides the user interface. The Node.js and Express backend handles supported server-side operations and communicates with external services when required.

The frontend and backend communicate through network requests. WebSocket communication may be used for features requiring real-time interaction.

## 2.1 High-Level Architecture Diagram

```mermaid
flowchart TB
    U[Student / User]
    A[Browser]
    F[React + TypeScript Frontend]
    B[Node.js + Express Backend]

    subgraph Frontend
        F1[UI Components]
        F2[Pages and Navigation]
        F3[Client-side State]
        F4[API Communication]
    end

    subgraph Backend
        B1[Express Routes]
        B2[Request Handling]
        B3[Application Services]
        B4[File Upload Handling]
        B5[WebSocket Server]
        B6[Error Handling]
    end

    AI[Google Gemini API]
    EXT[Other Configured Services]

    U --> A
    A --> F
    F --> F1
    F --> F2
    F --> F3
    F --> F4
    F4 -->|HTTP Requests| B
    B --> B1
    B1 --> B2
    B2 --> B3
    B2 --> B4
    B2 --> B5
    B3 -->|AI Requests| AI
    B3 --> EXT
    B1 --> B6
    B6 --> F
    B5 <-->|WebSocket| F
```

**Note:** This is a logical architecture diagram based on the known technology stack. Actual component connections must be verified against the current source code.

# 3. Architecture Style

## 3.1 Client–Server Architecture

The application separates user-facing functionality from server-side processing.

### Client Responsibilities

- Display application pages.
- Collect user input.
- Provide interactive controls.
- Send requests to the backend.
- Display server responses.
- Manage client-side interface state.

### Server Responsibilities

- Receive client requests.
- Validate incoming data.
- Execute application logic.
- Communicate with configured external services.
- Handle file uploads where supported.
- Manage real-time communication where implemented.
- Return appropriate responses.

## 3.2 Modular Architecture

The system should maintain logical separation between:

- User interface
- API communication
- Backend routes
- Business logic
- External integrations
- Error handling

This separation makes future changes easier to manage.

# 4. Frontend Architecture

## 4.1 Technology Stack

| Technology | Responsibility |
|---|---|
| React | Component-based user interface |
| TypeScript | Static type checking |
| Vite | Development server and production build |
| CSS and UI libraries | Application styling, where configured |

## 4.2 Frontend Components

### A. Presentation Layer

Responsible for displaying the interface.

Examples:
- Pages
- Navigation components
- Buttons and forms
- Learning activity interfaces
- Reusable UI components

### B. Application Layer

Responsible for coordinating user interactions.

Examples:
- Page-level logic
- Event handling
- Client-side state
- User interaction workflows

### C. Communication Layer

Responsible for communication with backend services.

Examples:
- HTTP requests
- API response processing
- Error handling
- WebSocket connections, where used

## 4.3 Frontend Architecture Diagram

```mermaid
flowchart TD
    U[User]
    APP[React Application]

    APP --> P[Pages]
    APP --> C[Reusable Components]
    APP --> S[Client-side State]
    
    P --> C
    P --> S
    P --> API[API Communication Layer]
    C --> S
    API --> B[Backend Server]
```

## 4.4 Frontend Design Principles

- Keep components focused on clear responsibilities.
- Avoid unnecessary duplication.
- Use TypeScript types for important data structures.
- Keep API communication organized.
- Provide loading and error states.
- Maintain consistent UI behavior.

# 5. Backend Architecture

## 5.1 Technology Stack

| Technology | Responsibility |
|---|---|
| Node.js | JavaScript runtime |
| Express | Backend application framework |
| Google Gemini SDK | AI service integration |
| Multer | Multipart file upload handling |
| ws | WebSocket communication |

These technologies are based on the known project dependencies. Their exact usage should be confirmed in the implementation.

## 5.2 Backend Responsibilities

The backend is responsible for:

1. Receiving incoming requests.
2. Processing supported API operations.
3. Validating request data.
4. Calling application services.
5. Integrating with external AI services.
6. Handling supported file uploads.
7. Managing WebSocket connections where required.
8. Returning appropriate responses.
9. Handling application errors.

## 5.3 Backend Request Flow

```mermaid
flowchart TD
    A[Incoming Request]
    B[Express Server]
    C[Route Handler]
    D[Request Validation]
    E[Application Logic]
    F[External Service if Required]
    G[Response Generation]
    H[Client]

    A --> B
    B --> C
    C --> D
    D -->|Valid| E
    D -->|Invalid| X[Error Response]
    E --> F
    F --> G
    G --> H
    X --> H
```

The actual route and middleware sequence should be verified in the backend source code.

# 6. External Service Integration

## 6.1 Google Gemini Integration

Eduana 2.0 includes the Google Gemini SDK in its known technology stack.

The intended integration flow is:

1. The user submits a supported AI request.
2. The frontend sends the request to the backend.
3. The backend validates the request.
4. The backend communicates with the configured AI provider.
5. The provider returns a response.
6. The backend processes the result.
7. The frontend displays the response.

### AI Integration Diagram

```mermaid
sequenceDiagram
    actor User
    participant UI as React Frontend
    participant API as Express Backend
    participant AI as Gemini API

    User->>UI: Submit prompt
    UI->>API: Send AI request
    API->>API: Validate request
    API->>AI: Send prompt
    AI-->>API: Return AI response
    API-->>UI: Return processed result
    UI-->>User: Display response
```

**Security rule:** The Gemini API key must remain on the server and must never be exposed through frontend source code.

## 6.2 File Upload Integration

Multer is included in the known dependency stack.

The intended upload flow is:

1. The user selects a file.
2. The frontend sends the file to a supported backend endpoint.
3. The backend validates the file.
4. The upload handler processes the file.
5. The backend returns the operation result.

Security considerations:

- Restrict permitted file types.
- Enforce file size limits.
- Generate safe filenames.
- Avoid trusting the original filename.
- Prevent unauthorized access to uploaded content.
- Avoid executing uploaded files.

## 6.3 Real-Time Communication

The project includes the `ws` dependency.

For supported real-time functionality, the WebSocket connection may follow this flow:

```mermaid
sequenceDiagram
    participant Client as Browser
    participant Server as WebSocket Server

    Client->>Server: Request connection
    Server-->>Client: Connection established
    Client->>Server: Send message
    Server->>Server: Validate and process
    Server-->>Client: Send response
    Client->>Server: Close connection
```

The actual message format, authentication, and connection lifecycle must be documented after examining the WebSocket implementation.

# 7. Communication Architecture

| Communication | Protocol | Purpose |
|---|---|---|
| Browser to frontend | HTTP/HTTPS | Load the application |
| Frontend to backend | HTTP/HTTPS | API communication |
| Frontend to backend | WebSocket | Real-time features, where implemented |
| Backend to AI provider | HTTPS | AI requests |
| Backend to other services | Depends on integration | External operations |

Production communication should use HTTPS.

# 8. Configuration Management

The application should use environment variables for configuration.

Potential configuration categories include:

| Configuration | Purpose |
|---|---|
| Server port | Backend listening port |
| API key | External AI provider authentication |
| Client URL | Allowed frontend origin |
| Runtime mode | Development or production |
| Upload configuration | File size and storage settings |

Example environment file structure:

```env
NODE_ENV=development
PORT=5000
GEMINI_API_KEY=your_api_key_here
CLIENT_URL=http://localhost:5173
```

**Important:**

- This is an illustrative template, not a verified list of existing variables.
- Check the actual source code before adding variables.
- Do not commit real API keys or secrets.
- Add local environment files to `.gitignore`.
- Provide a safe `.env.example` file without real credentials.

# 9. Error Handling Architecture

The system should handle errors at appropriate boundaries.

## 9.1 Frontend Error Handling

- Display understandable messages.
- Handle failed network requests.
- Provide feedback during loading.
- Prevent repeated invalid submissions where appropriate.

## 9.2 Backend Error Handling

- Validate incoming requests.
- Return appropriate HTTP status codes.
- Handle external service failures.
- Log useful diagnostic details.
- Avoid exposing sensitive internal information.

## 9.3 Error Handling Flow

```mermaid
flowchart TD
    A[Request Received]
    B[Process Request]
    C{Successful?}
    D[Return Success Response]
    E[Handle Error]
    F[Log Diagnostic Information]
    G[Return Safe Error Response]
    H[Frontend Displays Result]

    A --> B
    B --> C
    C -->|Yes| D
    C -->|No| E
    E --> F
    F --> G
    D --> H
    G --> H
```

# 10. Security Architecture

Security should be considered at every system boundary.

## 10.1 Frontend Security

- Avoid storing sensitive secrets in frontend code.
- Validate user input for usability.
- Avoid unsafe rendering of untrusted content.
- Use secure communication in production.

## 10.2 Backend Security

- Validate all untrusted incoming data.
- Enforce authentication and authorization where required.
- Protect external API credentials.
- Restrict file uploads.
- Apply suitable rate limits to sensitive endpoints.
- Configure CORS carefully.
- Avoid exposing internal errors.

## 10.3 External Service Security

- Keep provider credentials on the server.
- Handle provider failures safely.
- Avoid sending unnecessary personal information.
- Review third-party service data handling policies.

# 11. Deployment Architecture

The intended production deployment separates the frontend and backend responsibilities.

```mermaid
flowchart TD
    U[End User]
    B[Web Browser]
    H[Frontend Hosting]
    S[Backend Hosting]
    AI[Gemini API]

    U --> B
    B -->|HTTPS| H
    B -->|HTTPS API Requests| S
    S -->|HTTPS| AI
    AI --> S
    S --> B
```

The actual hosting provider, deployment configuration, persistent storage, and production topology are not yet specified.

These details will be finalized in the deployment documentation.

# 12. Architecture Decisions

| ID | Decision | Reason |
|---|---|---|
| ADR-001 | Use React for the frontend | Component-based interface development |
| ADR-002 | Use TypeScript | Improved type safety |
| ADR-003 | Use Vite | Frontend development and build tooling |
| ADR-004 | Use Node.js and Express | Backend request processing |
| ADR-005 | Integrate Gemini through the backend | Protect provider credentials |
| ADR-006 | Use WebSocket where required | Support real-time communication |

These decisions describe the known technology direction. They should be reviewed against actual implementation and future requirements.

# 13. Future Architecture Improvements

Potential improvements include:

- A clearly separated service layer.
- Centralized request validation.
- Consistent API response formats.
- Automated backend testing.
- Structured logging.
- Monitoring and health-check endpoints.
- Persistent database integration, if required.
- Improved authentication and authorization.
- Automated deployment pipelines.

# 14. Architecture Limitations and Pending Verification

The following details require source code inspection before this document can be considered finalized:

1. Actual frontend component hierarchy.
2. Actual Express routes and middleware.
3. Existing authentication and authorization design.
4. Actual AI request and response flow.
5. WebSocket event and message structure.
6. File upload validation and storage behavior.
7. Current persistence and database strategy.
8. Production hosting architecture.

No unverified component should be treated as an implemented feature.

# 15. Conclusion

The system architecture of Eduana 2.0 provides a foundation for understanding the application's frontend, backend, external integrations, and communication flow.

It establishes the architectural direction for future development while identifying areas that require verification against the source code.

This document will guide the preparation of component diagrams, deployment diagrams, UML diagrams, and technical implementation documentation.

---

**End of Document**