# WT2 Assignment 3 — Library Management System (PostgreSQL + Express)

## ER Diagram (R1)
```mermaid
erDiagram
    BOOKS ||--o{ LOANS : "1:N"
    MEMBERS ||--o{ LOANS : "1:N"
    BOOKS {
        uuid id PK
        text isbn UK
        text title
        text author
        text book_type
        int published_year
        int copies_total
        int copies_available
        text cover_url
        timestamptz created_at
    }
    MEMBERS {
        uuid id PK
        text full_name
        text email UK
        text student_id
        timestamptz created_at
    }
    LOANS {
        uuid id PK
        uuid book_id FK
        uuid member_id FK
        date loan_date
        date due_date
        date return_date
        text status
        timestamptz created_at
    }
