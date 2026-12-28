CREATE EXTENSION IF NOT EXISTS pgcrypto;

DROP TABLE IF EXISTS loans;
DROP TABLE IF EXISTS books;
DROP TABLE IF EXISTS members;

CREATE TABLE books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  isbn text NOT NULL UNIQUE,
  title text NOT NULL,
  author text NOT NULL,
  book_type text NOT NULL DEFAULT 'regular' CHECK (book_type IN ('regular', 'rare')),
  published_year int NOT NULL CHECK (published_year BETWEEN 1450 AND 2100),
  copies_total int NOT NULL CHECK (copies_total >= 0),
  copies_available int NOT NULL CHECK (copies_available >= 0 AND copies_available <= copies_total),
  cover_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text NOT NULL UNIQUE,
  student_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE loans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES books(id) ON DELETE RESTRICT,
  member_id uuid NOT NULL REFERENCES members(id) ON DELETE RESTRICT,
  loan_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date NOT NULL,
  return_date date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'returned', 'overdue')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (due_date >= loan_date),
  CHECK (return_date IS NULL OR return_date >= loan_date),
  UNIQUE (book_id, member_id, loan_date)
);

CREATE INDEX idx_books_title ON books (lower(title));
CREATE INDEX idx_loans_book_id ON loans (book_id);
CREATE INDEX idx_loans_member_id ON loans (member_id);
CREATE INDEX idx_loans_status ON loans (status);
