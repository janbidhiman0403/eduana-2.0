<img width="1917" height="1017" alt="image" src="https://github.com/user-attachments/assets/bc7f2db1-f97e-4192-a435-c0466e42f14f" />An AI-assisted, gamified learning platform
Learn • Practice • Create • Compete
A learning environment designed to bring study resources, practice activities, and AI-assisted learning experiences together.
<img width="1917" height="1078" alt="Screenshot 2026-12-15 161628" src="https://github.com/user-attachments/assets/842c7901-2886-4daf-bcc8-5653be4636db" />
<img width="1917" height="1078" alt="Screenshot 2026-12-15 161648" src="https://github.com/user-attachments/assets/69285d1b-6896-425c-b2cf-6945b16067e4" />
<img width="1917" height="1078" alt="Screenshot 2026-12-15 161704" src="https://github.com/user-attachments/assets/dcfa730b-5437-485b-b2a1-a9938c4779fb" />
<img width="1911" height="1078" alt="Screenshot 2026-12-15 161746" src="https://github.com/user-attachments/assets/7afdc3ef-bdb2-492e-b0d3-51dd5db1931d" />
<img width="1917" height="1078" alt="Screenshot 2026-12-15 161800" src="https://github.com/user-attachments/assets/f909b091-2111-4a9b-9acd-c85d8fa03084" />
<img width="1917" height="1078" alt="Screenshot 2026-12-15 161816" src="https://github.com/user-attachments/assets/00226483-7b12-49eb-a333-e156585a2775" />
<img width="1917" height="937" alt="Screenshot 2026-12-15 161840" src="https://github.com/user-attachments/assets/d355f965-fba3-4719-b1a8-b5b3421effa6" />
<img width="1917" height="971" alt="Screenshot 2026-12-15 161900" src="https://github.com/user-attachments/assets/d3e7be20-de87-4413-8feb-f07e1620abcd" />
<img width="1917" height="1023" alt="Screenshot 2026-12-15 161920" src="https://github.com/user-attachments/assets/b5c51780-e626-42b4-bc38-c9774d682af3" />
<img width="1917" height="1017" alt="Screenshot 2026-12-15 161958" src="https://github.com/user-attachments/assets/170ea474-7769-4b88-b734-d2dfb4fa41a4" />
Repository
</div>Table of contents
- About the project
- Problem statement
- Project goals
- Features
- Technology stack
- System architecture
- Application request flow
- Real-time communication flow
- Project structure
- Getting started
- Environment configuration
- Available scripts
- Security notes
- Development workflow
- Roadmap
- Contributing
- License
About the project
Eduana 2.0 is a web-based learning platform built with React and TypeScript, supported by a Node.js/Express server. The project brings learning activities and AI-assisted capabilities into one application.

The repository includes a React-based client, a server entry point, server-side modules, and integration with Google's Gemini API. It also includes WebSocket-related dependencies for real-time functionality.
Project status: This README documents the current repository at a high level. Features and integrations should be considered implemented only where they are present and working in the current codebase. The architecture diagrams describe the repository's visible technology boundaries; they are not a claim that every future or planned feature is already production-ready.

Problem statement
Learning resources and practice experiences are often spread across different tools. This can make it harder for learners to move between studying, revising, and testing their understanding.

Eduana aims to provide a unified application where learners can access educational content and interactive learning experiences, with AI assistance where configured.
Project goals
- Provide a clear, accessible learning interface.
- Organize learning activities and educational resources.
- Integrate AI-assisted capabilities through the Gemini API.
- Support interactive application experiences.
- Keep the client and server responsibilities separated.
- Establish a codebase that can be tested, maintained, and extended.
Features
The repository and project design are intended to support the following areas. Verify each feature in the running application before treating it as a release guarantee.
Area	Description
Learning interface	React-based user interface for navigating learning experiences.
AI integration	Server-side integration with Google's Gemini SDK.
Learning activities	Interactive learning and practice experiences exposed by the application.
File handling	Server-side upload handling through Multer where used by the application.
Real-time capability	WebSocket infrastructure for features that require live communication.
Server API	Express-based server entry point for application requests.
Screenshots
Add current screenshots of the running application here. Use repository-relative paths so the images render on GitHub.
docs/
└── screenshots/
    ├── dashboard.png
    ├── learning-page.png
    └── activity-page.png
Example once screenshots have been added:
<img width="1917" height="1078" alt="Screenshot 2026-12-15 161628" src="https://github.com/user-attachments/assets/70eced68-9360-4121-8875-b59d5fa0d453" />

Technology stack
Layer	Technology	Responsibility
Frontend	React 19	Component-based user interface
Language	TypeScript	Static typing across the application
Build tooling	Vite	Development server and frontend build
Backend	Node.js + Express	HTTP server and backend application logic
AI integration	Google GenAI SDK	Communication with Gemini models
Real-time	ws	WebSocket communication
File uploads	Multer	Multipart upload middleware
UI motion	Motion	Interface animation
Icons	Lucide React	Icon components
Configuration	dotenv	Environment-variable loading
Package versions: Refer to package.json and the lockfile for the exact dependency versions installed in a given checkout.
System architecture
Eduana follows a client-server structure. The browser renders the React application. The server entry point starts the backend and coordinates HTTP requests and any configured real-time services. AI requests that require the Gemini credential should be handled by the server rather than exposing the secret in browser code.
```mermaid
flowchart TB
    Learner([Learner / Administrator])
    subgraph Client["Client — Browser"]
        UI["React 19 + TypeScript"]
        Components["Pages and UI Components"]
        State["Client State and Interaction"]
        UI --> Components
        UI --> State
    end

    subgraph Server["Application Server — Node.js"]
        Entry["server.ts / Express"]
        API["HTTP API and Middleware"]
        Modules["Server-side Modules"]
        Upload["Multer Upload Handling"]
        WS["WebSocket Service"]
        Entry --> API
        Entry --> WS
        API --> Modules
        API --> Upload
    end

    Gemini["Google Gemini API"]
    Files[(Uploaded / Application Files)]

    Learner --> UI
    UI <-->|HTTP / JSON| Entry
    State --> UI
    Modules <-->|Server-side AI requests| Gemini
    Upload --> Files
    Learner <-->|WebSocket, where enabled| WS
```
Architecture responsibilities
Component	Responsibility
React client	Renders screens and captures user interactions.
Express server	Receives and processes HTTP requests.
Server modules	Keep backend capabilities separated from the server entry point.
Gemini integration	Performs AI-related operations using a server-side API key.
Upload middleware	Handles multipart file uploads where configured.
WebSocket service	Supports bidirectional real-time communication where configured.
Design principles
1. Separation of concerns: UI rendering, HTTP handling, and server-side capabilities should have distinct responsibilities.
2. Secret isolation: Private API credentials belong on the server, never in frontend source code.
3. Maintainability: Keep feature-specific logic in focused modules instead of expanding one large entry-point file.
4. Type safety: Use TypeScript types at important application boundaries.
5. Incremental verification: Test a feature after changing it, rather than relying only on a successful build.
Application request flow
The following sequence illustrates a typical client-to-server request. The exact endpoint and response depend on the feature being used.
```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Browser as React Client
    participant Server as Express Server
    participant Feature as Server Module
    participant AI as Gemini API

    User->>Browser: Perform an action
    Browser->>Server: Send HTTP request
    Server->>Server: Validate and process request
    Server->>Feature: Call relevant server logic
    opt AI-assisted operation
        Feature->>AI: Send prompt / request
        AI-->>Feature: Return generated result
    end
    Feature-->>Server: Return operation result
    Server-->>Browser: Send HTTP response
    Browser-->>User: Display result
```
Real-time communication flow
The repository includes the ws WebSocket dependency. The diagram below represents the intended lifecycle for a feature that uses WebSockets. Confirm the actual message types and authentication rules in the server implementation before extending this flow.
```mermaid
sequenceDiagram
    autonumber
    actor UserA as Client A
    actor UserB as Client B
    participant Server as WebSocket Server

    UserA->>Server: Establish WebSocket connection
    UserB->>Server: Establish WebSocket connection
    Server-->>UserA: Connection accepted
    Server-->>UserB: Connection accepted
    UserA->>Server: Send feature event
    Server->>Server: Validate and route event
    Server-->>UserB: Deliver permitted event
    UserB-->>Server: Send response / next event
    Server-->>UserA: Deliver permitted update
```
Project structure
The repository currently has a top-level src/ directory, a server/ directory, and root-level configuration and server-entry files. The outline below shows the confirmed top-level organization; it intentionally does not invent the names of nested modules.
eduana-2.0/
├── public/                 # Static public assets
├── src/                    # React client source
├── server/                 # Backend modules
├── .env.example            # Environment-variable template
├── .gitignore
├── index.html              # Vite HTML entry
├── metadata.json
├── package.json            # Scripts and dependencies
├── package-lock.json       # npm dependency lockfile
├── bun.lock                # Bun lockfile
├── server.ts               # Server entry point
├── tsconfig.json           # TypeScript configuration
├── vite.config.ts          # Vite configuration
└── README.md
For a more detailed source map, inspect the actual files under src/ and server/. Keep this section synchronized when the folder structure changes.
Getting started
Prerequisites
Install the following before running the project:
- Node.js — use a version compatible with the installed Vite and TypeScript dependencies.
- npm — included with Node.js.
- A Google Gemini API key for AI-powered functionality.
Check your installed versions:
node --version
npm --version
1. Clone the repository
git clone https://github.com/janbidhiman0403/eduana-2.0.git
cd eduana-2.0
2. Install dependencies
npm install
3. Configure environment variables
Create a local environment file from the template:

Windows PowerShell
Copy-Item .env.example .env.local
macOS / Linux
cp .env.example .env.local
Open .env.local and add your Gemini API key:
GEMINI_API_KEY=your_actual_gemini_api_key
Do not commit .env.local or share your API key.
4. Start the development server
npm run dev
Open the local URL printed in the terminal by the development server.
5. Create a production frontend build
npm run build
The build output is generated by Vite. A successful frontend build does not, by itself, prove that every backend route or runtime feature works correctly.
Environment configuration
Variable	Required for	Description
GEMINI_API_KEY	Gemini-powered features	API key used by the server to authenticate with Google Gemini.
Keep real credentials in local environment files or your deployment platform's secret manager.

Never:
- Put private API keys in React components.
- Prefix a server-only secret with VITE_.
- Commit .env.local or other files containing real credentials.
- Paste credentials into issues, screenshots, or public logs.
Available scripts
The scripts below are defined in the repository's package.json.
Command	Purpose
npm run dev	Starts the application through the TypeScript server entry point.
npm start	Starts the application using the configured start command.
npm run build	Runs the Vite production build.
npm run preview	Serves the generated Vite build for local preview.
npm run lint	Runs the TypeScript compiler with --noEmit as the current type-check script.
npm run clean	Runs the configured cleanup command.
Note: The current lint script performs TypeScript checking; it is not an ESLint rule-based lint run. The clean script uses a Unix-style rm command and may need adjustment for native Windows PowerShell.

Security notes
Security is an ongoing engineering requirement, not a one-time setup task.
- Keep Gemini credentials server-side.
- Validate and limit uploaded file types and sizes.
- Validate user input on the server, even when the client also validates it.
- Apply authentication and authorization checks to protected operations.
- Avoid returning secrets, password-reset tokens, or sensitive internal errors in API responses.
- Use HTTPS in production.
- Review dependency vulnerabilities regularly.
- Add rate limiting to sensitive and resource-intensive endpoints.
- Store production data in a properly managed persistent data store when required.
Do not describe the application as production-secure until these controls have been implemented and tested.
Development workflow
A recommended workflow for contributions and maintenance:
1. Create a feature branch.
2. Make a focused change.
3. Run the type check.
4. Run the production build.
5. Test the affected feature manually and with automated tests where available.
6. Review the diff for secrets, debug code, and unrelated changes.
7. Commit with a descriptive message.
8. Open a pull request with a summary and test evidence.
Example:
git checkout -b feature/describe-your-change
npm run lint
npm run build
git diff
git add .
git commit -m "feat: describe the change"
Roadmap
The following are improvement goals, not claims about currently completed functionality.
- [ ] Expand setup and contributor documentation.
- [ ] Add screenshots and a product walkthrough.
- [ ] Document all API endpoints and request/response schemas.
- [ ] Add unit and integration tests.
- [ ] Add end-to-end tests for critical user journeys.
- [ ] Review authentication, authorization, and file-upload security.
- [ ] Evaluate a persistent production database and migration strategy.
- [ ] Add automated CI checks with GitHub Actions.
- [ ] Add structured logging and error monitoring.
- [ ] Document deployment and backup procedures.
- [ ] Add accessibility and responsive-design checks.
Contributing
Contributions, suggestions, and bug reports are welcome.
1. Fork the repository.
2. Create a feature branch.
3. Make and test your changes.
4. Submit a pull request with a clear description.
For bugs, include reproduction steps, expected behavior, actual behavior, and relevant sanitized logs. Never include API keys or personal data.
