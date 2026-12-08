-- Member 2: persistent interview question bank, per-student progress/bookmarks,
-- and Accepted as an application lifecycle status.

CREATE TABLE IF NOT EXISTS public.interview_questions (
  id text PRIMARY KEY,
  title text NOT NULL,
  category text NOT NULL CHECK (category IN ('Technical','HR','Aptitude & Reasoning')),
  difficulty text NOT NULL CHECK (difficulty IN ('Beginner','Intermediate','Advanced')),
  question text NOT NULL,
  answer text NOT NULL,
  explanation text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.student_interview_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  question_id text NOT NULL REFERENCES public.interview_questions(id) ON DELETE CASCADE,
  reviewed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(student_id, question_id)
);

CREATE TABLE IF NOT EXISTS public.student_interview_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  question_id text NOT NULL REFERENCES public.interview_questions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(student_id, question_id)
);

ALTER TABLE public.interview_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_interview_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_interview_bookmarks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS interview_questions_read_authenticated ON public.interview_questions;
CREATE POLICY interview_questions_read_authenticated ON public.interview_questions
  FOR SELECT TO authenticated USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS interview_questions_admin_write ON public.interview_questions;
CREATE POLICY interview_questions_admin_write ON public.interview_questions
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS student_interview_progress_select_own ON public.student_interview_progress;
CREATE POLICY student_interview_progress_select_own ON public.student_interview_progress
  FOR SELECT TO authenticated USING (public.is_student_owner(student_id) OR public.is_admin());
DROP POLICY IF EXISTS student_interview_progress_insert_own ON public.student_interview_progress;
CREATE POLICY student_interview_progress_insert_own ON public.student_interview_progress
  FOR INSERT TO authenticated WITH CHECK (public.is_student_owner(student_id));
DROP POLICY IF EXISTS student_interview_progress_update_own ON public.student_interview_progress;
CREATE POLICY student_interview_progress_update_own ON public.student_interview_progress
  FOR UPDATE TO authenticated USING (public.is_student_owner(student_id))
  WITH CHECK (public.is_student_owner(student_id));
DROP POLICY IF EXISTS student_interview_progress_delete_own ON public.student_interview_progress;
CREATE POLICY student_interview_progress_delete_own ON public.student_interview_progress
  FOR DELETE TO authenticated USING (public.is_student_owner(student_id));

DROP POLICY IF EXISTS student_interview_bookmarks_select_own ON public.student_interview_bookmarks;
CREATE POLICY student_interview_bookmarks_select_own ON public.student_interview_bookmarks
  FOR SELECT TO authenticated USING (public.is_student_owner(student_id) OR public.is_admin());
DROP POLICY IF EXISTS student_interview_bookmarks_insert_own ON public.student_interview_bookmarks;
CREATE POLICY student_interview_bookmarks_insert_own ON public.student_interview_bookmarks
  FOR INSERT TO authenticated WITH CHECK (public.is_student_owner(student_id));
DROP POLICY IF EXISTS student_interview_bookmarks_delete_own ON public.student_interview_bookmarks;
CREATE POLICY student_interview_bookmarks_delete_own ON public.student_interview_bookmarks
  FOR DELETE TO authenticated USING (public.is_student_owner(student_id));

GRANT SELECT ON public.interview_questions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_interview_progress TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.student_interview_bookmarks TO authenticated;

INSERT INTO public.interview_questions (id,title,category,difficulty,question,answer,explanation) VALUES
('tech-001','Object-Oriented Programming (OOP)','Technical','Beginner','What is OOP? Explain its four main principles.','Object-oriented programming organizes software around objects that combine data and behavior. Its four commonly taught principles are encapsulation (keeping data and methods together and controlling access), abstraction (exposing essential behavior while hiding implementation details), inheritance (deriving a class from another to reuse or extend behavior), and polymorphism (using a common interface for different implementations).','A class is a blueprint; an object is an instance of that class.'),
('tech-002','DBMS Fundamentals','Technical','Beginner','What is a DBMS, and why is it used?','A Database Management System is software used to define, store, retrieve, update, and administer data. It provides controlled access, data integrity, concurrency management, backup and recovery, and query facilities. Examples include PostgreSQL, MySQL, and SQL Server.',NULL),
('tech-003','C vs C++','Technical','Intermediate','What are the main differences between C and C++?','C is primarily a procedural language. C++ supports procedural and object-oriented programming, classes, inheritance, polymorphism, templates, and a larger standard library. C++ also provides stronger abstraction facilities such as classes and RAII. Both are compiled languages and share many low-level programming concepts.','C++ is not simply “C with classes”; it has a distinct and extensive language and standard library.'),
('tech-004','SQL Joins','Technical','Intermediate','What is the difference between INNER JOIN and LEFT JOIN?','INNER JOIN returns only rows with matching join keys in both tables. LEFT JOIN returns every row from the left table and matching rows from the right; when no right-side match exists, right-side columns are NULL.',NULL),
('tech-005','HTTP and REST APIs','Technical','Intermediate','What is a REST API? Name common HTTP methods.','A REST-style API exposes resources through a consistent interface, commonly using HTTP. GET retrieves a representation, POST submits data or creates a resource, PUT replaces a resource, PATCH partially updates a resource, and DELETE removes a resource. Well-designed APIs use appropriate status codes and validate authorization on the server.',NULL),
('hr-001','Tell Me About Yourself','HR','Beginner','Tell me about yourself.','Give a concise, role-relevant introduction: your current education or experience, two relevant skills or achievements, and what kind of opportunity you are seeking. For example: “I am a final-year computer science student interested in backend development. I have built a small REST API using Node.js and PostgreSQL, where I practised data modelling and testing. I am looking for an entry-level role where I can contribute while continuing to learn.”','Keep it around 60–90 seconds and tailor it to the role. Avoid repeating your entire resume.'),
('hr-002','Strengths','HR','Beginner','What are your strengths?','Choose two strengths that matter for the role and support each with a brief example. For instance: “I am systematic at problem-solving. During a college project, I broke a complex issue into smaller testable parts and helped the team isolate the cause.”','Use evidence rather than unsupported adjectives.'),
('hr-003','Why Should We Select You?','HR','Intermediate','Why should we select you?','Connect the employer’s needs to your relevant skills, evidence, and willingness to learn. A strong answer is specific: “This role needs someone comfortable with SQL and collaborative development. I have used SQL in a project, worked with Git in a team, and can explain the trade-offs in my implementation. I would bring that foundation and a strong learning mindset.”',NULL),
('hr-004','Handling a Challenge','HR','Intermediate','Describe a time you faced a challenge in a team and how you handled it.','Use the STAR structure: Situation (context), Task (your responsibility), Action (the steps you personally took), and Result (the outcome and learning). Be honest about your contribution and explain how you communicated with teammates.',NULL),
('hr-005','Career Goals','HR','Beginner','Where do you see yourself in five years?','Describe a realistic direction connected to the role: building strong fundamentals, taking ownership of larger tasks, and developing expertise in a relevant area. Avoid claiming certainty about a specific title; emphasize growth and contribution.',NULL),
('apt-001','Percentage Calculation','Aptitude & Reasoning','Beginner','A product priced at ₹800 is discounted by 15%. What is the sale price?','Discount = 15% of 800 = 0.15 × 800 = ₹120. Sale price = 800 − 120 = ₹680.','For a discount of p%, multiply the marked price by (1 − p/100).'),
('apt-002','Ratio and Proportion','Aptitude & Reasoning','Beginner','The ratio of two numbers is 3:5 and their sum is 64. Find the numbers.','There are 3 + 5 = 8 equal parts. One part is 64 ÷ 8 = 8. The numbers are 3 × 8 = 24 and 5 × 8 = 40.',NULL),
('apt-003','Time and Work','Aptitude & Reasoning','Intermediate','A can complete a task in 6 days and B in 3 days. How long will they take working together at constant rates?','A’s rate is 1/6 task per day and B’s rate is 1/3. Combined rate = 1/6 + 1/3 = 1/2 task per day. Time = 1 ÷ (1/2) = 2 days.',NULL),
('apt-004','Number Series','Aptitude & Reasoning','Beginner','Find the next number: 2, 6, 12, 20, 30, __.','42. The differences are 4, 6, 8, and 10; the next difference is 12, so 30 + 12 = 42. Equivalently, the terms are n × (n + 1).',NULL),
('apt-005','Logical Ordering','Aptitude & Reasoning','Intermediate','Riya is taller than Aman. Aman is taller than Dev. Who is the shortest?','Dev is the shortest because Riya > Aman > Dev in height.','Translate each statement into an ordered relation, then combine the relations.')
ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title,category=EXCLUDED.category,difficulty=EXCLUDED.difficulty,
 question=EXCLUDED.question,answer=EXCLUDED.answer,explanation=EXCLUDED.explanation,is_active=true,updated_at=now();

ALTER TABLE public.applications DROP CONSTRAINT IF EXISTS applications_status_check;
ALTER TABLE public.applications ADD CONSTRAINT applications_status_check
CHECK (status = ANY (ARRAY['Applied','Under Review','Shortlisted','Interview Scheduled','Selected','Accepted','Rejected']));
