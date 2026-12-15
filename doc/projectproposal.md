Project Proposal
Eduana 2.0 — AI-Assisted Learning Platform
Document field	Details
Project name	Eduana 2.0
Document type	Project Proposal
Version	1.0
Status	Proposed project documentation
Repository	https://github.com/janbidhiman0403/eduana-2.0
Prepared for	Eduana 2.0 project stakeholders
Last updated	15 December 2026
1. Executive Summary
Eduana 2.0 is a web-based learning platform intended to bring educational activities and AI-assisted learning capabilities together in one application. The project uses a React and TypeScript client with a Node.js and Express server. The repository also includes integration with Google's Gemini SDK and WebSocket-related infrastructure.

The purpose of this project is to provide learners with a single digital environment in which they can access learning experiences, practise concepts, and use supported AI-assisted features. The platform is intended to be developed incrementally, with attention to usability, maintainability, security, and software quality.

This proposal describes the motivation, objectives, scope, intended users, high-level solution, technology choices, deliverables, risks, and proposed development stages for Eduana 2.0.
Documentation note: This proposal describes the project direction and the technology visible in the repository. It does not claim that every proposed capability is complete, tested, or production-ready. The implementation and current feature set must be verified against the source code and running application.

2. Background
Learners may need to move between separate tools for accessing study material, practising what they have learned, and getting help when they are stuck. Moving between disconnected tools can interrupt the learning process and make progress harder to organize.

Web applications can bring related learning activities into a more consistent experience. AI services can also support selected learning workflows, provided their outputs are reviewed appropriately and the application handles user data and credentials safely.

Eduana 2.0 is being developed to explore this unified approach through a modern web application.
3. Problem Statement
Learners may face the following challenges:
- Learning resources and practice activities can be distributed across multiple platforms.
- Learners may not have a convenient way to move from studying a topic to practising it.
- Getting explanations or guidance may require switching to another application.
- Interactive learning experiences can be difficult to manage when they are not part of a consistent platform.
- Developers need a maintainable foundation to add and improve learning features over time.
Eduana 2.0 aims to address these challenges by providing a unified application for supported learning experiences and AI-assisted functionality.
4. Proposed Solution
The proposed solution is a browser-based application with a React frontend and a Node.js/Express backend.

The frontend is responsible for presenting the user interface and collecting user interactions. The backend is responsible for server-side application operations and integrations that should not expose private credentials to the browser. The project includes a Google Gemini SDK integration for AI-assisted operations and WebSocket-related infrastructure for functionality that requires real-time communication.
4.1 High-Level Solution Diagram
```mermaid
flowchart TD
    User["Learner / Platform User"]
    subgraph App["Eduana 2.0"]
        Frontend["Web Client<br/>React + TypeScript"]
        Backend["Application Server<br/>Node.js + Express"]
        Features["Server-side Feature Modules"]
        Realtime["WebSocket Capability<br/>(where enabled)"]
        Frontend <-->|"HTTP requests / responses"| Backend
        Backend --> Features
        Backend --> Realtime
    end
    AI["Google Gemini API"]
    Features <-->|"AI requests / results"| AI
    User --> Frontend
```
5. Project Objectives
5.1 Primary Objectives
1. Develop a unified web application for supported learning activities.
2. Provide a clear and usable interface for learners.
3. Integrate AI-assisted functionality through a server-side Gemini integration.
4. Organize frontend and backend responsibilities to support maintainability.
5. Provide a foundation for interactive and real-time capabilities where required.
6. Improve the reliability, security, and testability of the application as it evolves.
5.2 Engineering Objectives
- Use TypeScript to improve type safety in supported parts of the codebase.
- Keep frontend presentation separate from backend business logic.
- Store credentials in environment variables or a deployment secret manager.
- Document system requirements, architecture, APIs, and testing.
- Introduce automated tests and continuous integration as the project matures.
- Review dependencies and security-sensitive operations regularly.
6. Project Scope
6.1 In Scope
The project scope includes the following areas, subject to confirmation against the current implementation:
- A browser-based React user interface.
- Server-side application functionality using Node.js and Express.
- AI integration using Google's Gemini SDK.
- Learning and practice experiences exposed by the application.
- File-upload handling where implemented and enabled.
- WebSocket-based real-time functionality where implemented and enabled.
- Technical documentation, testing, and deployment improvements.
6.2 Out of Scope for This Proposal
The following are not guaranteed deliverables of the current version unless separately designed and implemented:
- A native Android or iOS application.
- Guaranteed AI accuracy or replacement of qualified teachers.
- Offline access to all platform features.
- Enterprise-scale availability or performance guarantees.
- Payment processing or subscription management.
- Any specific third-party integration not confirmed in the source code.
7. Intended Users and Stakeholders
User / stakeholder	Interest in the project
Learners	Access learning activities and supported study features.
Platform administrators	Manage or oversee platform content and operations, where such capabilities exist.
Project developer	Build, maintain, test, and document the application.
Evaluators / reviewers	Assess functionality, design decisions, code quality, and project outcomes.
User permissions and exact roles must be specified in the Software Requirements Specification and verified against the authentication and authorization implementation.
8. Technology Overview
Technology	Intended responsibility
React	Build the browser-based user interface.
TypeScript	Add static typing to application code.
Vite	Support frontend development and production builds.
Node.js	Run server-side JavaScript/TypeScript.
Express	Handle HTTP routes and middleware.
Google Gemini SDK	Connect supported server-side features to Gemini models.
WebSocket (ws)	Provide a real-time communication mechanism where required.
Multer	Handle multipart file uploads where configured.
Exact versions and scripts should be taken from the repository's package.json and lockfile.
9. Expected Deliverables
Deliverable	Description
Working web application	The implemented and runnable Eduana 2.0 application.
Project README	Setup instructions, overview, technology stack, and architecture diagrams.
Project proposal	This document, describing the project direction and scope.
Software Requirements Specification	Functional and non-functional requirements.
Architecture documentation	System architecture and component responsibilities.
UML documentation	Use-case, sequence, activity, and class diagrams as appropriate.
Database documentation	Data model and database design, based on the actual persistence layer.
API documentation	Available endpoints, request formats, responses, and error behavior.
Test documentation	Test strategy, test cases, and recorded results.
Deployment documentation	Environment setup and deployment procedure.
10. Proposed Development Approach
The project will be improved incrementally. Each stage should produce a reviewable result before the next stage begins.
```mermaid
flowchart TD
    A["1. Understand current repository"] --> B["2. Define requirements"]
    B --> C["3. Document architecture and design"]
    C --> D["4. Implement or improve features"]
    D --> E["5. Test and review"]
    E --> F{"Acceptance criteria met?"}
    F -->|"No"| D
    F -->|"Yes"| G["6. Prepare release / deployment"]
    G --> H["7. Monitor and improve"]
```
Proposed stages
1. Repository understanding: inspect the existing source code, scripts, configuration, and running application.
2. Requirements: document user needs, functional requirements, non-functional requirements, and constraints.
3. Design: document architecture, data flow, interfaces, and data models.
4. Implementation: make focused improvements without unnecessarily rewriting working code.
5. Verification: run relevant tests, type checks, builds, and manual checks.
6. Release preparation: configure production settings, secrets, deployment, and operational documentation.
7. Continuous improvement: collect feedback and prioritize future work.
11. Risks and Mitigation
Risk	Potential impact	Proposed mitigation
AI service unavailable or rate-limited	AI-assisted features may fail temporarily.	Handle errors, set sensible limits, and provide clear user feedback.
API key exposure	Unauthorized use of the AI service.	Keep secrets on the server and use environment-based configuration.
Unsafe file uploads	Malicious or oversized files may affect the server.	Validate file type and size, restrict access, and store files safely.
Incomplete test coverage	Regressions may go unnoticed.	Add unit, integration, and end-to-end tests for critical flows.
Data loss or inconsistent persistence	User or application data may be lost.	Select an appropriate persistent storage strategy and define backup procedures.
Scope growth	Delays and unfinished features.	Prioritize requirements and deliver improvements in small stages.
External dependency changes	Integrations may stop working or require updates.	Pin and review dependencies and monitor provider changes.
12. Success Criteria
The project will be considered to have met its initial engineering goals when:
- The application can be installed and started using documented instructions.
- The main supported user journeys work as described in the requirements.
- AI credentials are not exposed in client-side code or public repository files.
- Server-side input and file-upload handling have appropriate validation.
- Critical application flows have repeatable tests.
- The production build completes successfully.
- Architecture, requirements, API, and deployment documentation match the implemented system.
- Known limitations and setup requirements are clearly documented.
Specific measurable targets, such as response-time thresholds, availability, and test coverage, should be agreed and recorded in the non-functional requirements document rather than invented in this proposal.
13. Assumptions and Dependencies
- Users access the application through a supported modern web browser.
- Internet connectivity is required for server-hosted functionality and external AI services.
- AI-assisted features depend on a valid Gemini API credential and provider availability.
- The developer has access to the repository and the required development tools.
- The current source code remains the authority for determining which features are implemented.
14. Conclusion
Eduana 2.0 aims to provide a unified web-based learning experience supported by modern frontend and backend technologies and selected AI capabilities. This proposal establishes the project's purpose, scope, objectives, stakeholders, expected deliverables, and development approach.

The next engineering activity is to create the Software Requirements Specification (SRS). That document will translate the project goals into clear, uniquely identified, and testable requirements that can guide implementation and verification.
Document Control
Version	Date	Description
1.0	15 December 2026	Initial project proposal.