
# Class Diagram – Eduana 2.0

| Document Information | Details |
|---|---|
| Project Name | Eduana 2.0 |
| Document Type | UML – Class Diagram |
| Version | 1.0 |
| Status | Draft – Pending Source Code Verification |
| Prepared For | Eduana 2.0 Project Documentation |

---

## 1. Introduction

A Class Diagram is a UML structural diagram that represents the static structure of a software system.

It describes:

- Classes and their responsibilities.
- Attributes and properties.
- Methods and operations.
- Relationships between classes.
- Dependencies between different components.

For Eduana 2.0, the class diagram provides a conceptual view of the application's learning, authentication, interactive activity, and AI-assisted functionality.

## 2. Purpose

The purpose of this document is to:

1. Identify the major logical entities in the system.
2. Represent relationships between different entities.
3. Support object-oriented design.
4. Improve code organization and maintainability.
5. Provide a reference for implementation and testing.

## 3. Class Diagram Scope

The proposed class model covers these logical areas:

| Area | Responsibility |
|---|---|
| User Management | Represents application users and roles. |
| Authentication | Handles authentication-related operations. |
| Learning Resources | Represents learning content. |
| Interactive Activities | Represents quizzes and other activities. |
| AI Assistance | Handles AI-related requests and responses. |
| Administration | Represents administrative operations. |

These are logical design concepts, not confirmation that the application contains classes with these exact names.

## 4. Main Classes

### 4.1 User

**Purpose:** Represents a user of the application.

| Attribute | Type | Description |
|---|---|---|
| userId | string | Unique user identifier. |
| name | string | User's display name. |
| email | string | User's email address. |
| role | string | User's application role. |

**Proposed Methods:**

- login()
- logout()
- updateProfile()

### 4.2 AuthenticationService

**Purpose:** Represents authentication-related business logic.

| Attribute | Type | Description |
|---|---|---|
| sessionStatus | boolean | Indicates whether a session is active. |

**Proposed Methods:**

- authenticate()
- validateCredentials()
- createSession()
- terminateSession()

### 4.3 LearningResource

**Purpose:** Represents an educational resource.

| Attribute | Type | Description |
|---|---|---|
| resourceId | string | Unique resource identifier. |
| title | string | Resource title. |
| description | string | Resource description. |
| category | string | Resource category. |
| content | string | Resource content or reference. |

**Proposed Methods:**

- getResource()
- updateResource()
- displayResource()

### 4.4 Activity

**Purpose:** Represents an interactive learning activity.

| Attribute | Type | Description |
|---|---|---|
| activityId | string | Unique activity identifier. |
| title | string | Activity title. |
| type | string | Type of activity. |
| difficulty | string | Activity difficulty level. |

**Proposed Methods:**

- startActivity()
- submitAnswer()
- calculateResult()

### 4.5 Quiz

**Purpose:** Represents a quiz-based learning activity.

| Attribute | Type | Description |
|---|---|---|
| quizId | string | Unique quiz identifier. |
| questions | array | Collection of quiz questions. |
| totalQuestions | number | Number of questions. |
| passingScore | number | Required passing score, if applicable. |

**Proposed Methods:**

- loadQuestions()
- submitQuiz()
- calculateScore()

### 4.6 AIService

**Purpose:** Represents the integration with an external AI service.

| Attribute | Type | Description |
|---|---|---|
| modelName | string | Configured AI model name. |
| serviceStatus | string | Service availability status. |

**Proposed Methods:**

- generateResponse()
- processPrompt()
- handleAIError()

### 4.7 AIRequest

**Purpose:** Represents a request submitted to the AI functionality.

| Attribute | Type | Description |
|---|---|---|
| requestId | string | Unique request identifier. |
| prompt | string | User-submitted prompt. |
| createdAt | Date | Request creation time. |
| status | string | Request processing status. |

**Proposed Methods:**

- validatePrompt()
- createRequest()
- updateStatus()

### 4.8 AIResponse

**Purpose:** Represents the response returned by the AI service.

| Attribute | Type | Description |
|---|---|---|
| responseId | string | Unique response identifier. |
| content | string | Generated response content. |
| generatedAt | Date | Response generation time. |
| status | string | Response status. |

**Proposed Methods:**

- formatResponse()
- getResponse()

### 4.9 Administrator

**Purpose:** Represents an administrative user.

| Attribute | Type | Description |
|---|---|---|
| adminId | string | Administrator identifier. |
| permissions | string[] | Assigned permissions. |

**Proposed Methods:**

- manageResources()
- manageUsers()
- manageSettings()

Note: Administrator may be implemented as a User with an administrative role rather than a separate class.

---

## 5. UML Class Diagram

The following Mermaid diagram represents the proposed conceptual design.

```mermaid
classDiagram
    class User {
        +string userId
        +string name
        +string email
        +string role
        +login()
        +logout()
        +updateProfile()
    }

    class AuthenticationService {
        +boolean sessionStatus
        +authenticate()
        +validateCredentials()
        +createSession()
        +terminateSession()
    }

    class LearningResource {
        +string resourceId
        +string title
        +string description
        +string category
        +string content
        +getResource()
        +updateResource()
        +displayResource()
    }

    class Activity {
        +string activityId
        +string title
        +string type
        +string difficulty
        +startActivity()
        +submitAnswer()
        +calculateResult()
    }

    class Quiz {
        +string quizId
        +array questions
        +number totalQuestions
        +number passingScore
        +loadQuestions()
        +submitQuiz()
        +calculateScore()
    }

    class AIService {
        +string modelName
        +string serviceStatus
        +generateResponse()
        +processPrompt()
        +handleAIError()
    }

    class AIRequest {
        +string requestId
        +string prompt
        +Date createdAt
        +string status
        +validatePrompt()
        +createRequest()
        +updateStatus()
    }

    class AIResponse {
        +string responseId
        +string content
        +Date generatedAt
        +string status
        +formatResponse()
        +getResponse()
    }

    class Administrator {
        +string adminId
        +string[] permissions
        +manageResources()
        +manageUsers()
        +manageSettings()
    }

    User --> AuthenticationService : uses
    User --> LearningResource : accesses
    User --> Activity : participates
    Activity <|-- Quiz
    User --> AIRequest : submits
    AIService --> AIRequest : processes
    AIService --> AIResponse : generates
    AIRequest --> AIResponse : receives
    Administrator --|> User : specialized role
    Administrator --> LearningResource : manages
```

---

## 6. Class Relationships

| Relationship | Classes | Explanation |
|---|---|---|
| Association | User – LearningResource | A user accesses learning resources. |
| Association | User – Activity | A user participates in activities. |
| Association | User – AIRequest | A user submits AI requests. |
| Dependency | User – AuthenticationService | User authentication depends on authentication functionality. |
| Inheritance | Quiz – Activity | Quiz is modeled as a specialized activity. |
| Association | AIService – AIRequest | AI service processes submitted requests. |
| Association | AIService – AIResponse | AI service generates responses. |
| Association | AIRequest – AIResponse | A request may produce a response. |
| Inheritance | Administrator – User | Administrator is modeled as a specialized user role. |

## 7. Relationship Types Explained

### 7.1 Association

Association represents a relationship between two classes.

Example:

A User accesses LearningResource.

### 7.2 Inheritance

Inheritance allows one class to inherit the properties and behavior of another class.

Example:

Quiz inherits the common properties of Activity.

### 7.3 Dependency

Dependency represents a relationship where one class uses another class to perform an operation.

Example:

Authentication functionality is used when a user logs in.

## 8. Suggested Object-Oriented Design Principles

The following principles should guide the implementation:

### Encapsulation

Keep internal data protected and expose operations through appropriate methods.

### Abstraction

Expose only the necessary functionality while hiding implementation details.

### Inheritance

Use inheritance only when a genuine parent-child relationship exists.

### Polymorphism

Allow different activity types to provide their own implementations of common operations where appropriate.

### Single Responsibility Principle

Each class should have one clear responsibility.

---

## 9. Suggested Class Organization

A possible logical organization is:

```text
src/
├── types/
│   ├── user.types.ts
│   ├── learning.types.ts
│   └── activity.types.ts
│
├── services/
│   ├── auth.service.ts
│   ├── learning.service.ts
│   └── ai.service.ts
│
└── components/
    ├── learning/
    ├── activities/
    └── ai/
    
server/
├── services/
│   ├── auth.service.ts
│   ├── ai.service.ts
│   └── learning.service.ts
│
└── types/
    └── index.ts
```

This is an example of a possible organization, not a recommendation to duplicate existing services or restructure the repository without inspection.

---

## 10. Design Considerations

1. Avoid unnecessary class duplication.
2. Separate frontend presentation logic from backend business logic.
3. Validate user input before processing.
4. Avoid exposing sensitive information in user objects.
5. Keep AI integration logic separate from UI components.
6. Use appropriate TypeScript interfaces and types.
7. Avoid unnecessary inheritance.
8. Keep class responsibilities clear and focused.

## 11. Verification Checklist

| No. | Verification Item | Status |
|---|---|---|
| 1 | Identify actual user and role types | Pending |
| 2 | Identify authentication implementation | Pending |
| 3 | Identify learning resource structures | Pending |
| 4 | Identify activity and quiz structures | Pending |
| 5 | Identify AI service implementation | Pending |
| 6 | Verify administrator functionality | Pending |
| 7 | Match class relationships with actual code | Pending |
| 8 | Update diagram using verified source structures | Pending |

## 12. Conclusion

The Class Diagram provides a conceptual representation of the main entities and their relationships in Eduana 2.0.

It helps developers understand the expected structure of the application and provides a foundation for object-oriented implementation.

The final class diagram should be updated after inspecting the actual TypeScript interfaces, classes, services, and backend modules.
