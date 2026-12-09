export type InterviewCategory = 'Technical' | 'HR' | 'Aptitude & Reasoning' | 'Programming';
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

  {
    id: 'tech-006', title: 'ACID Properties', category: 'Technical', difficulty: 'Beginner',
    question: 'What do the ACID properties mean in a relational database transaction?',
    answer: 'Atomicity means all transaction steps succeed or none do. Consistency means a committed transaction preserves database rules. Isolation means concurrent transactions behave as though they were suitably separated. Durability means committed changes survive failures.',
    explanation: 'For a bank transfer, debit and credit should both happen or neither should happen; this illustrates atomicity.'
  },
  {
    id: 'tech-007', title: 'Database Indexes', category: 'Technical', difficulty: 'Intermediate',
    question: 'What is a database index, and what trade-offs does it introduce?',
    answer: 'An index is an auxiliary data structure that helps the database locate rows without scanning the entire table. It can speed up suitable reads, filters, joins, and ordering, but consumes storage and adds work to inserts, updates, and deletes because the index must also be maintained.',
    explanation: 'Indexes are most useful on columns frequently used in selective queries; more indexes are not automatically better.'
  },
  {
    id: 'tech-008', title: 'Process vs Thread', category: 'Technical', difficulty: 'Advanced',
    question: 'Explain the difference between a process and a thread.',
    answer: 'A process is an executing program with its own virtual address space and operating-system resources. Threads are execution paths within a process; threads in the same process share its address space and resources while maintaining their own stacks and execution state. Communication between threads is usually cheaper, but shared state requires synchronization.',
    explanation: 'A race condition can occur when threads access shared mutable data without suitable coordination.'
  },
  {
    id: 'hr-006', title: 'Receiving Feedback', category: 'HR', difficulty: 'Intermediate',
    question: 'Tell me about a time you received constructive feedback.',
    answer: 'Choose a real example. Briefly explain the feedback, how you clarified what needed to change, the specific action you took, and the result. Show that you listened without becoming defensive and can describe what you learned.',
    explanation: 'Use a genuine example; interviewers value reflection more than a claim that you never receive criticism.'
  },
  {
    id: 'hr-007', title: 'Managing Conflict', category: 'HR', difficulty: 'Advanced',
    question: 'How would you handle a disagreement with a teammate about an important technical decision?',
    answer: 'First clarify the shared goal and each person’s concerns. Compare options against agreed criteria such as user impact, reliability, cost, and maintainability. Use evidence or a small experiment where possible, document the decision, and support the agreed direction. Escalate respectfully only when the risk or decision authority requires it.',
    explanation: 'Demonstrate listening, evidence-based reasoning, and commitment to the team outcome.'
  },
  {
    id: 'hr-008', title: 'Area for Improvement', category: 'HR', difficulty: 'Beginner',
    question: 'What is one professional skill you are currently working to improve?',
    answer: 'Choose a real, manageable development area that is not a core disqualifying requirement for the role. Explain what you noticed, the concrete steps you are taking, and how you measure improvement.',
    explanation: 'Avoid disguised strengths such as “I work too hard”; give an honest example and show progress.'
  },
  {
    id: 'apt-006', title: 'Weighted Average', category: 'Aptitude & Reasoning', difficulty: 'Beginner',
    question: 'A student scores 70 in a test worth 40% and 80 in a test worth 60%. What is the weighted average?',
    answer: 'Weighted average = (70 × 0.40) + (80 × 0.60) = 28 + 48 = 76.',
    explanation: 'Convert each weight to a decimal, multiply by its value, and add the products.'
  },
  {
    id: 'apt-007', title: 'Basic Probability', category: 'Aptitude & Reasoning', difficulty: 'Intermediate',
    question: 'A fair six-sided die is rolled once. What is the probability of getting an even number greater than 2?',
    answer: 'The possible outcomes are 1 through 6. The even outcomes greater than 2 are 4 and 6, so there are 2 favourable outcomes out of 6. Probability = 2/6 = 1/3.',
    explanation: 'Probability = favourable outcomes ÷ total equally likely outcomes.'
  },
  {
    id: 'apt-008', title: 'Relative Speed', category: 'Aptitude & Reasoning', difficulty: 'Advanced',
    question: 'Two vehicles travel in opposite directions at 45 km/h and 55 km/h. What is their relative speed?',
    answer: 'For motion in opposite directions, add the speeds: 45 + 55 = 100 km/h.',
    explanation: 'For motion in the same direction, relative speed is the difference between the speeds.'
  },
  {
    id: 'prog-001', title: 'Variables and Data Types', category: 'Programming', difficulty: 'Beginner',
    question: 'What is a variable, and why do programming languages use data types?',
    answer: 'A variable is a named reference to a value that a program can use and, in many languages, update. A data type defines the kind of value and the operations that are valid for it, such as integers for whole numbers, strings for text, and booleans for true/false values.',
    explanation: 'Some languages check types mainly at compile time; others perform more checks at runtime.'
  },
  {
    id: 'prog-002', title: 'Loops', category: 'Programming', difficulty: 'Beginner',
    question: 'What is the purpose of a loop? Name two common loop structures.',
    answer: 'A loop repeats a block of instructions while a condition holds or for each item in a collection. Common structures include a for loop, often used when iterating over a range or collection, and a while loop, which continues while its condition is true.',
    explanation: 'Make sure a loop has a reachable termination condition to avoid unintended infinite loops.'
  },
  {
    id: 'prog-003', title: 'Arrays', category: 'Programming', difficulty: 'Beginner',
    question: 'What is an array, and how is an element commonly accessed?',
    answer: 'An array stores an ordered sequence of elements, commonly of the same type in statically typed languages. An element is accessed by its index; many mainstream languages use zero-based indexing, so the first element is at index 0.',
    explanation: 'Accessing an index outside the valid range can cause an error or undefined behavior depending on the language.'
  },
  {
    id: 'prog-004', title: 'Palindrome Check', category: 'Programming', difficulty: 'Intermediate',
    question: 'Describe an algorithm to check whether a string is a palindrome.',
    answer: 'Normalize the string according to the problem rules (for example, case-fold and remove spaces if requested). Then compare characters from the left and right moving inward. If every pair matches, it is a palindrome; a mismatch means it is not. This two-pointer approach takes O(n) time and O(1) extra space when normalization is performed in place or not required.',
    explanation: 'Clarify whether punctuation, spaces, and letter case should be ignored before implementing.'
  },
  {
    id: 'prog-005', title: 'Binary Search', category: 'Programming', difficulty: 'Intermediate',
    question: 'How does binary search work, and what condition must the input satisfy?',
    answer: 'Binary search repeatedly compares the target with the middle element and discards the half that cannot contain the target. It requires the search range to be ordered according to the comparison being used. Its time complexity is O(log n).',
    explanation: 'After each comparison, update the bounds so the middle element is not examined again; this ensures progress.'
  },
  {
    id: 'prog-006', title: 'Big-O Complexity', category: 'Programming', difficulty: 'Advanced',
    question: 'What does O(n log n) describe, and how does it compare with O(n²) for large inputs?',
    answer: 'Big-O describes an asymptotic upper bound on how an algorithm’s resource use grows with input size, ignoring constant factors and lower-order terms. O(n log n) generally grows more slowly than O(n²), so algorithms with n log n growth tend to scale better for sufficiently large inputs, although constants and data characteristics still matter.',
    explanation: 'For example, comparison-based merge sort has O(n log n) time, while a simple nested-loop comparison of all pairs is O(n²).'
  },
  {
    id: 'prog-007', title: 'Recursion', category: 'Programming', difficulty: 'Intermediate',
    question: 'What is recursion, and what two elements must a correct recursive solution include?',
    answer: 'Recursion is a technique where a function solves a problem by calling itself on a smaller instance. A correct recursive solution needs a base case that stops recursion and a recursive step that makes progress toward that base case.',
    explanation: 'Without a reachable base case or progress toward it, recursion may continue until a stack overflow or resource limit.'
  },
  {
    id: 'prog-008', title: 'Detecting a Linked-List Cycle', category: 'Programming', difficulty: 'Advanced',
    question: 'How can you detect whether a singly linked list contains a cycle using O(1) extra space?',
    answer: 'Use Floyd’s tortoise-and-hare algorithm. Move a slow pointer one node at a time and a fast pointer two nodes at a time. If they meet, a cycle exists. If the fast pointer reaches null (or its next pointer is null), the list has no cycle. The algorithm uses O(1) extra space and O(n) time.',
    explanation: 'The faster pointer gains one node per iteration relative to the slower pointer, so it eventually meets it inside a cycle.'
  },
];
