export type InterviewCategory = 'Technical' | 'HR' | 'Aptitude & Reasoning';
export type InterviewDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface InterviewQuestion {
  id: string;
  title: string;
  category: InterviewCategory;
  difficulty: InterviewDifficulty;
  question: string;
  answer: string;
  explanation?: string;
}

export const INTERVIEW_QUESTION_BANK: InterviewQuestion[] = [
  {
    id: 'tech-001', title: 'Object-Oriented Programming (OOP)', category: 'Technical', difficulty: 'Beginner',
    question: 'What is OOP? Explain its four main principles.',
    answer: 'Object-oriented programming organizes software around objects that combine data and behavior. Its four commonly taught principles are encapsulation (keeping data and methods together and controlling access), abstraction (exposing essential behavior while hiding implementation details), inheritance (deriving a class from another to reuse or extend behavior), and polymorphism (using a common interface for different implementations).',
    explanation: 'A class is a blueprint; an object is an instance of that class.'
  },
  {
    id: 'tech-002', title: 'DBMS Fundamentals', category: 'Technical', difficulty: 'Beginner',
    question: 'What is a DBMS, and why is it used?',
    answer: 'A Database Management System is software used to define, store, retrieve, update, and administer data. It provides controlled access, data integrity, concurrency management, backup and recovery, and query facilities. Examples include PostgreSQL, MySQL, and SQL Server.',
  },
  {
    id: 'tech-003', title: 'C vs C++', category: 'Technical', difficulty: 'Intermediate',
    question: 'What are the main differences between C and C++?',
    answer: 'C is primarily a procedural language. C++ supports procedural and object-oriented programming, classes, inheritance, polymorphism, templates, and a larger standard library. C++ also provides stronger abstraction facilities such as classes and RAII. Both are compiled languages and share many low-level programming concepts.',
    explanation: 'C++ is not simply “C with classes”; it has a distinct and extensive language and standard library.'
  },
  {
    id: 'tech-004', title: 'SQL Joins', category: 'Technical', difficulty: 'Intermediate',
    question: 'What is the difference between INNER JOIN and LEFT JOIN?',
    answer: 'INNER JOIN returns only rows with matching join keys in both tables. LEFT JOIN returns every row from the left table and matching rows from the right; when no right-side match exists, right-side columns are NULL.',
  },
  {
    id: 'tech-005', title: 'HTTP and REST APIs', category: 'Technical', difficulty: 'Intermediate',
    question: 'What is a REST API? Name common HTTP methods.',
    answer: 'A REST-style API exposes resources through a consistent interface, commonly using HTTP. GET retrieves a representation, POST submits data or creates a resource, PUT replaces a resource, PATCH partially updates it, and DELETE removes it. Well-designed APIs use appropriate status codes and validate authorization on the server.',
  },
  {
    id: 'hr-001', title: 'Tell Me About Yourself', category: 'HR', difficulty: 'Beginner',
    question: 'Tell me about yourself.',
    answer: 'Give a concise, role-relevant introduction: your current education or experience, two relevant skills or achievements, and what kind of opportunity you are seeking. For example: “I am a final-year computer science student interested in backend development. I have built a small REST API using Node.js and PostgreSQL, where I practised data modelling and testing. I am looking for an entry-level role where I can contribute while continuing to learn.”',
    explanation: 'Keep it around 60–90 seconds and tailor it to the role. Avoid repeating your entire resume.'
  },
  {
    id: 'hr-002', title: 'Strengths', category: 'HR', difficulty: 'Beginner',
    question: 'What are your strengths?',
    answer: 'Choose two strengths that matter for the role and support each with a brief example. For instance: “I am systematic at problem-solving. During a college project, I broke a complex issue into smaller testable parts and helped the team isolate the cause.”',
    explanation: 'Use evidence rather than unsupported adjectives.'
  },
  {
    id: 'hr-003', title: 'Why Should We Select You?', category: 'HR', difficulty: 'Intermediate',
    question: 'Why should we select you?',
    answer: 'Connect the employer’s needs to your relevant skills, evidence, and willingness to learn. A strong answer is specific: “This role needs someone comfortable with SQL and collaborative development. I have used SQL in a project, worked with Git in a team, and can explain the trade-offs in my implementation. I would bring that foundation and a strong learning mindset.”',
  },
  {
    id: 'hr-004', title: 'Handling a Challenge', category: 'HR', difficulty: 'Intermediate',
    question: 'Describe a time you faced a challenge in a team and how you handled it.',
    answer: 'Use the STAR structure: Situation (context), Task (your responsibility), Action (the steps you personally took), and Result (the outcome and learning). Be honest about your contribution and explain how you communicated with teammates.',
  },
  {
    id: 'hr-005', title: 'Career Goals', category: 'HR', difficulty: 'Beginner',
    question: 'Where do you see yourself in five years?',
    answer: 'Describe a realistic direction connected to the role: building strong fundamentals, taking ownership of larger tasks, and developing expertise in a relevant area. Avoid claiming certainty about a specific title; emphasize growth and contribution.',
  },
  {
    id: 'apt-001', title: 'Percentage Calculation', category: 'Aptitude & Reasoning', difficulty: 'Beginner',
    question: 'A product priced at ₹800 is discounted by 15%. What is the sale price?',
    answer: 'Discount = 15% of 800 = 0.15 × 800 = ₹120. Sale price = 800 − 120 = ₹680.',
    explanation: 'For a discount of p%, multiply the marked price by (1 − p/100).'
  },
  {
    id: 'apt-002', title: 'Ratio and Proportion', category: 'Aptitude & Reasoning', difficulty: 'Beginner',
    question: 'The ratio of two numbers is 3:5 and their sum is 64. Find the numbers.',
    answer: 'There are 3 + 5 = 8 equal parts. One part is 64 ÷ 8 = 8. The numbers are 3 × 8 = 24 and 5 × 8 = 40.',
  },
  {
    id: 'apt-003', title: 'Time and Work', category: 'Aptitude & Reasoning', difficulty: 'Intermediate',
    question: 'A can complete a task in 6 days and B in 3 days. How long will they take working together at constant rates?',
    answer: 'A’s rate is 1/6 task per day and B’s rate is 1/3. Combined rate = 1/6 + 1/3 = 1/2 task per day. Time = 1 ÷ (1/2) = 2 days.',
  },
  {
    id: 'apt-004', title: 'Number Series', category: 'Aptitude & Reasoning', difficulty: 'Beginner',
    question: 'Find the next number: 2, 6, 12, 20, 30, __.',
    answer: '42. The differences are 4, 6, 8, and 10; the next difference is 12, so 30 + 12 = 42. Equivalently, the terms are n × (n + 1).',
  },
  {
    id: 'apt-005', title: 'Logical Ordering', category: 'Aptitude & Reasoning', difficulty: 'Intermediate',
    question: 'Riya is taller than Aman. Aman is taller than Dev. Who is the shortest?',
    answer: 'Dev is the shortest because Riya > Aman > Dev in height.',
    explanation: 'Translate each statement into an ordered relation, then combine the relations.'
  },
];
