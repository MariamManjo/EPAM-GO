export interface QuizQuestion {
  id: string
  topic: string
  question: string
  options: [string, string, string, string]
  correct: 0 | 1 | 2 | 3
  explanation: string
}

export const QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    topic: '.NET',
    question: 'Which language is used in the .NET programs?',
    options: ['Java', 'C#', 'Python', 'Ruby'],
    correct: 1,
    explanation: 'C# for ASP.NET Core — not "C hashtag".',
  },
  {
    id: 'q2',
    topic: 'SAP',
    question: 'Which language do you learn from scratch in the SAP program?',
    options: ['ABAP', 'Swift', 'Kotlin', 'Go'],
    correct: 0,
    explanation: 'ABAP — older than the office espresso machine.',
  },
  {
    id: 'q3',
    topic: 'Docker',
    question: 'Which tool packages an app and everything it needs into a container?',
    options: ['Git', 'Excel', 'Docker', 'Photoshop'],
    correct: 2,
    explanation: 'Docker ships "works on my machine" to Prod.',
  },
  {
    id: 'q4',
    topic: 'Git',
    question: 'Which tool is used for version control?',
    options: ['Docker', 'Git', 'Power BI', 'Stripe'],
    correct: 1,
    explanation: 'Git tracks code — and who broke the build.',
  },
  {
    id: 'q5',
    topic: 'Data',
    question: 'Which language is used to query relational databases?',
    options: ['HTML', 'CSS', 'SQL', 'C++'],
    correct: 2,
    explanation: 'SQL — never run DELETE without WHERE.',
  },
  {
    id: 'q6',
    topic: 'Python',
    question: 'In the January 2025 PYPL ranking cited on the EPAM Python page, which language ranked first?',
    options: ['Python', 'Java', 'C#', 'PHP'],
    correct: 0,
    explanation: 'Python #1 — one import, zero boilerplate.',
  },
  {
    id: 'q7',
    topic: 'QA Java',
    question: 'Which language is used in the featured Ukraine automated testing program?',
    options: ['JavaScript', 'C#', 'Ruby', 'Java'],
    correct: 3,
    explanation: 'Automated Testing in Java catches demo bugs.',
  },
  {
    id: 'q8',
    topic: 'QA JS',
    question: 'Which language is used in the featured Lithuania automated testing program?',
    options: ['JavaScript', 'Java', 'Python', 'ABAP'],
    correct: 0,
    explanation: 'Automated Testing in JS at node_modules speed.',
  },
  {
    id: 'q9',
    topic: 'Data Quality',
    question: 'Fill in the blank. Data blank Engineering makes sure data is accurate and trustworthy.',
    options: ['Speed', 'Quality', 'Color', 'Storage'],
    correct: 1,
    explanation: 'Data Quality keeps NaN out of dashboards.',
  },
  {
    id: 'q10',
    topic: 'Data Viz',
    question: 'Fill in the blank. Data blank turns raw data into charts and dashboards.',
    options: ['Deletion', 'Encryption', 'Migration', 'Visualization'],
    correct: 3,
    explanation: 'Data Visualization makes Monday charts readable.',
  },
]

export const SPARES: QuizQuestion[] = [
  {
    id: 's1',
    topic: 'Cloud',
    question: 'Which cloud platform is run by Amazon?',
    options: ['Azure', 'AWS', 'Heroku', 'Vercel'],
    correct: 1,
    explanation: 'AWS — 99.99% uptime, 3 AM billing alerts.',
  },
  {
    id: 's2',
    topic: 'Web',
    question: 'Which language runs natively in every web browser?',
    options: ['JavaScript', 'Go', 'Rust', 'COBOL'],
    correct: 0,
    explanation: 'JavaScript runs natively in browsers.',
  },
  {
    id: 's3',
    topic: 'Database',
    question: 'Which of these is a relational database?',
    options: ['Redis', 'Kafka', 'PostgreSQL', 'Nginx'],
    correct: 2,
    explanation: 'PostgreSQL holds production together.',
  },
  {
    id: 's4',
    topic: 'Agile',
    question: 'Which 15-minute daily meeting always turns into 45 minutes?',
    options: ['Standup', 'Retrospective', 'Sprint Review', 'Backlog'],
    correct: 0,
    explanation: 'Daily Standup — "one quick thing..."',
  },
  {
    id: 's5',
    topic: 'Prod Rule',
    question: 'When should you NEVER deploy to Production?',
    options: ['Tuesday 10:00', 'Wednesday 14:00', 'Friday 17:55', 'Monday 11:00'],
    correct: 2,
    explanation: 'Never deploy at Friday 17:55.',
  },
]

export const ALL_QUESTIONS = [...QUESTIONS, ...SPARES]
