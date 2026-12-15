
# Database Normalization

## Document Information

| Field | Details |
|---|---|
| Project Name | Eduana 2.0 |
| Document Name | Database Normalization |
| Document ID | DB-006 |
| Version | 1.0 |
| Status | Proposed |
| Prepared For | Eduana 2.0 Project |
| Last Updated | December 2026 |

---

## 1. Introduction

Database normalization is the process of organizing data into structured tables to reduce unnecessary duplication and improve data consistency.

For Eduana 2.0, normalization is proposed to organize information related to users, learning resources, activities, quizzes, questions, AI requests, and user activity records.

The purpose of this document is to explain how normalization principles can be applied to the proposed database design.

**Important:** This document describes a proposed database design. The actual database technology, tables, and relationships must be verified against the project's implementation before treating this design as final.

---

## 2. Objectives of Normalization

The main objectives are:

1. Reduce duplicate data.
2. Improve data consistency.
3. Avoid unnecessary data repetition.
4. Maintain relationships between database tables.
5. Improve data insertion, updating, and deletion.
6. Make database maintenance easier.
7. Support future application improvements.

---

## 3. Problems with an Unnormalized Database

An unnormalized database may store multiple types of information in one large table.

For example:

| User_ID | User_Name | Quiz_Name | Question_1 | Question_2 | Score |
|---|---|---|---|---|---|
| 1 | Rahul | Python Quiz | What is Python? | What is a variable? | 8 |
| 1 | Rahul | HTML Quiz | What is HTML? | What is a tag? | 9 |
| 2 | Priya | Python Quiz | What is Python? | What is a variable? | 7 |

### Problems

- User information is repeated.
- Quiz information is repeated.
- Adding questions becomes difficult.
- Updating user information requires multiple changes.
- Deleting a quiz record may accidentally remove useful information.

Normalization helps solve these problems by separating related information into appropriate tables.

---

## 4. First Normal Form (1NF)

### Definition

A database table is in First Normal Form when:

- Each column contains a single value.
- Each record can be uniquely identified.
- There are no repeating groups of columns.
- Each field contains an atomic value.

### Example: Before 1NF

| User_ID | User_Name | Enrolled_Courses |
|---|---|---|
| 1 | Rahul | Python, Java, HTML |
| 2 | Priya | Python, CSS |

The Enrolled_Courses column contains multiple values.

### Example: After 1NF

| User_ID | User_Name | Course |
|---|---|---|
| 1 | Rahul | Python |
| 1 | Rahul | Java |
| 1 | Rahul | HTML |
| 2 | Priya | Python |
| 2 | Priya | CSS |

A more maintainable relational design would separate users, courses, and enrollments into individual related tables.

### Application in Eduana 2.0

- Store individual user attributes in separate columns.
- Store each learning resource as a separate record.
- Store each quiz question as an individual record.
- Store individual user activity events separately.

---

## 5. Second Normal Form (2NF)

### Definition

A table is in Second Normal Form when:

1. It is already in 1NF.
2. Every non-key attribute depends on the entire candidate key.
3. There are no partial dependencies on part of a composite key.

### Example: Before 2NF

Consider an enrollment table with a composite key:

| User_ID | Course_ID | User_Name | Course_Name |
|---|---|---|---|
| 1 | C101 | Rahul | Python |
| 1 | C102 | Rahul | Java |
| 2 | C101 | Priya | Python |

Here:

- User_Name depends only on User_ID.
- Course_Name depends only on Course_ID.
- Both attributes do not depend on the complete composite key.

### Example: After 2NF

**Users**

| User_ID | User_Name |
|---|---|
| 1 | Rahul |
| 2 | Priya |

**Courses**

| Course_ID | Course_Name |
|---|---|
| C101 | Python |
| C102 | Java |

**Enrollments**

| User_ID | Course_ID |
|---|---|
| 1 | C101 |
| 1 | C102 |
| 2 | C101 |

### Application in Eduana 2.0

Separate user information, learning resource information, and their relationships into appropriate tables.

For example:

- Users stores user details.
- Learning_Resources stores learning material details.
- A separate relationship table can represent user-resource interactions if required.

---

## 6. Third Normal Form (3NF)

### Definition

A table is in Third Normal Form when:

1. It is already in 2NF.
2. Non-key attributes depend directly on the primary key.
3. There are no unwanted transitive dependencies.

### Example: Before 3NF

| User_ID | User_Name | Department_ID | Department_Name |
|---|---|---|---|
| 1 | Rahul | D01 | Computer Science |
| 2 | Priya | D02 | Information Technology |

Here:

- User_ID determines Department_ID.
- Department_ID determines Department_Name.
- Department_Name depends indirectly on User_ID.

### Example: After 3NF

**Users**

| User_ID | User_Name | Department_ID |
|---|---|---|
| 1 | Rahul | D01 |
| 2 | Priya | D02 |

**Departments**

| Department_ID | Department_Name |
|---|---|
| D01 | Computer Science |
| D02 | Information Technology |

### Application in Eduana 2.0

If additional information such as departments, categories, or resource types needs to be maintained independently, it can be stored in separate reference tables.

This prevents the same descriptive information from being unnecessarily repeated.

---

## 7. Proposed Normalized Database Structure

The following tables represent a proposed logical structure for Eduana 2.0.

| Table | Purpose |
|---|---|
| Users | Stores user account information |
| Learning_Resources | Stores learning material information |
| Activities | Stores interactive activity information |
| Quizzes | Stores quiz information |
| Questions | Stores individual quiz questions |
| AI_Requests | Stores AI request records |
| AI_Responses | Stores AI response records |
| User_Activity | Stores user activity history |

### Proposed Relationships

- One user may have multiple AI requests.
- One user may have multiple activity records.
- One quiz may contain multiple questions.
- One learning resource may be associated with multiple activities if required.
- One AI request may have one or more response records depending on the implementation.

These relationships must be adjusted to match the actual application requirements.

---

## 8. Normalization Comparison

| Normal Form | Main Rule | Benefit |
|---|---|---|
| 1NF | Atomic values | Removes repeating groups |
| 2NF | Full dependency on candidate key | Removes partial dependencies |
| 3NF | No transitive dependency | Reduces indirect dependencies |
| BCNF | Every determinant is a candidate key | Handles certain advanced dependency problems |

### BCNF (Boyce-Codd Normal Form)

BCNF is a stronger version of 3NF.

A table is in BCNF when every determinant is a candidate key.

It can be considered when complex relationships or overlapping candidate keys create dependency problems.

BCNF is not automatically necessary for every application table.

---

## 9. Benefits for Eduana 2.0

Applying suitable normalization principles can provide:

1. Better data organization.
2. Reduced data duplication.
3. Improved data integrity.
4. Easier database updates.
5. Better long-term maintainability.
6. More reliable relationships between records.
7. Easier extension of the application.

---

## 10. Possible Trade-offs

Normalization also has some trade-offs:

- More tables may be required.
- Queries may require additional JOIN operations.
- Complex queries may become harder to maintain.
- Excessive normalization may affect read performance in some workloads.

Database design should balance consistency, maintainability, and application performance.

Denormalization should only be considered when a measured performance requirement justifies it.

---

## 11. Data Integrity Rules

The proposed database should follow these principles:

- Every table should have a suitable primary key.
- Foreign keys should reference valid records.
- Required fields should use NOT NULL constraints.
- Unique values should use UNIQUE constraints where appropriate.
- Data types should match the stored information.
- Validation should be applied before inserting or updating records.
- Deletion behavior should be defined carefully to prevent accidental data loss.

---

## 12. Normalization Verification Checklist

Before finalizing the database design, verify:

- [ ] Each table has a primary key.
- [ ] Every field contains atomic values.
- [ ] Repeating groups have been removed.
- [ ] Partial dependencies have been reviewed.
- [ ] Transitive dependencies have been reviewed.
- [ ] Foreign-key relationships are valid.
- [ ] Duplicate data has been minimized.
- [ ] Query performance has been considered.
- [ ] The proposed structure matches the actual application.

---

## 13. Conclusion

Database normalization is an important part of designing a reliable and maintainable database.

For Eduana 2.0, the proposed application of 1NF, 2NF, and 3NF provides a structured approach to organizing user information, learning resources, quizzes, activities, and AI interaction records.

The final database design must be validated against the actual source code and database implementation before deployment.
