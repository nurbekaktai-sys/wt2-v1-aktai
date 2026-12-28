INSERT INTO books (isbn, title, author, book_type, published_year, copies_total, copies_available) VALUES
('9780132350884', 'Clean Code', 'Robert C. Martin', 'regular', 2008, 5, 4),
('9780201616224', 'The Pragmatic Programmer', 'Andrew Hunt', 'regular', 1999, 4, 3),
('9780134494166', 'Clean Architecture', 'Robert C. Martin', 'regular', 2017, 3, 3),
('9781449373320', 'Designing Data-Intensive Applications', 'Martin Kleppmann', 'regular', 2017, 4, 3),
('9780596007126', 'Head First Design Patterns', 'Eric Freeman', 'regular', 2004, 3, 2),
('9780262033848', 'Introduction to Algorithms', 'Thomas H. Cormen', 'regular', 2009, 6, 5),
('9780134685991', 'Effective Java', 'Joshua Bloch', 'regular', 2018, 4, 4),
('9781617292231', 'Grokking Algorithms', 'Aditya Bhargava', 'regular', 2016, 5, 5),
('9780321125217', 'Domain-Driven Design', 'Eric Evans', 'rare', 2003, 2, 2),
('9780135957059', 'History of Kazakhstan (Rare Edition)', 'Archive Press', 'rare', 1925, 2, 2)
ON CONFLICT (isbn) DO NOTHING;

INSERT INTO members (full_name, email, student_id) VALUES
('Nurbek Aktai', 'nurbek.aktai@aitu.edu.kz', '252817'),
('Sofiya Kim', 'sofiya.kim@aitu.edu.kz', '252818'),
('Timur Kassenov', 'timur.kassenov@aitu.edu.kz', '252819'),
('Alikhan Satpayev', 'alikhan.satpayev@aitu.edu.kz', '252820'),
('Dana Nurpeisova', 'dana.nurpeisova@aitu.edu.kz', '252821')
ON CONFLICT (email) DO NOTHING;

INSERT INTO loans (book_id, member_id, loan_date, due_date, status)
SELECT b.id, m.id, CURRENT_DATE - 10, CURRENT_DATE + 4, 'active'
FROM books b, members m WHERE b.isbn = '9780132350884' AND m.student_id = '252817'
ON CONFLICT DO NOTHING;

INSERT INTO loans (book_id, member_id, loan_date, due_date, status)
SELECT b.id, m.id, CURRENT_DATE - 8, CURRENT_DATE + 6, 'active'
FROM books b, members m WHERE b.isbn = '9780201616224' AND m.student_id = '252818'
ON CONFLICT DO NOTHING;

INSERT INTO loans (book_id, member_id, loan_date, due_date, status)
SELECT b.id, m.id, CURRENT_DATE - 20, CURRENT_DATE - 6, 'overdue'
FROM books b, members m WHERE b.isbn = '9781449373320' AND m.student_id = '252819'
ON CONFLICT DO NOTHING;

INSERT INTO loans (book_id, member_id, loan_date, due_date, return_date, status)
SELECT b.id, m.id, CURRENT_DATE - 15, CURRENT_DATE - 1, CURRENT_DATE - 2, 'returned'
FROM books b, members m WHERE b.isbn = '9780596007126' AND m.student_id = '252820'
ON CONFLICT DO NOTHING;

INSERT INTO loans (book_id, member_id, loan_date, due_date, status)
SELECT b.id, m.id, CURRENT_DATE - 3, CURRENT_DATE + 11, 'active'
FROM books b, members m WHERE b.isbn = '9780321125217' AND m.student_id = '252821'
ON CONFLICT DO NOTHING;
