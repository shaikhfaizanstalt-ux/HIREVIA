export type UserRole = 'student' | 'recruiter' | 'college' | 'admin';

export type ThemeMode = 'dark' | 'light';

export type ApplicationStatus =
  | 'Applied'
  | 'Under Review'
  | 'Shortlisted'
  | 'Interview Scheduled'
  | 'Selected'
  | 'Accepted'
  | 'Rejected';

export type JobApprovalStatus = 'Approved' | 'Pending' | 'Rejected';

export type JobType = 'Full-Time' | 'Internship';

export type WorkMode = 'Remote' | 'Hybrid' | 'On-site';

export type AccountStatus = 'Active' | 'Suspended';

export type AssessmentCategory = 'Aptitude' | 'Technical MCQ' | 'Programming';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface EducationEntry {
  degree: string;
  institution: string;
  yearRange: string;
  gpa: string;
}

export interface StudentRecord {
  id: string;
  profileId?: string;
  name: string;
  email: string;
  phone: string;
  collegeId: string;
  collegeName: string;
  department: string;
  graduationYear: number;
  cgpa: number;
  avatarUrl?: string;
  headline: string;
  bio: string;
  education: EducationEntry[];
  technicalSkills: string[];
  softSkills: string[];
  resumeFileName: string;
  resumeUpdatedAt: string;
  placementStatus: 'Preparing' | 'Interviewing' | 'Placed';
  eligibleForDrives: boolean;
  accountStatus: AccountStatus;
  skillProgress: {
    skill: string;
    score: number;
  }[];
}

export interface CompanyRecord {
  id: string;
  name: string;
  initials: string;
  industry: string;
  location: string;
  website: string;
  size: string;
  description: string;
  recruiterName: string;
  recruiterEmail: string;
  verified: boolean;
  accountStatus: AccountStatus;
}

export interface JobListing {
  id: string;
  companyId: string;
  companyName: string;
  companyInitials: string;
  title: string;
  type: JobType;
  workMode: WorkMode;
  location: string;
  compensation: string;
  requiredSkills: string[];
  eligibilityCriteria: string;
  minCgpa: number;
  deadline: string;
  postedAt: string;
  description: string;
  responsibilities: string[];
  isActive: boolean;
  approvalStatus: JobApprovalStatus;
  rejectionReason?: string;
}

export interface ApplicationRecord {
  id: string;
  jobId: string;
  studentId: string;
  appliedAt: string;
  status: ApplicationStatus;
  coverNote: string;
  interviewDate?: string;
  updatedAt: string;
}

export interface AssessmentQuestion {
  id: string;
  question: string;
  codeSnippet?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
}

export interface AssessmentItem {
  id: string;
  title: string;
  category: AssessmentCategory;
  difficulty: DifficultyLevel;
  durationMinutes: number;
  description: string;
  isActive: boolean;
  questions: AssessmentQuestion[];
}

export interface AssessmentAttempt {
  id: string;
  assessmentId: string;
  assessmentTitle: string;
  category: AssessmentCategory;
  studentId: string;
  completedAt: string;
  score: number;
  totalQuestions: number;
  timeTakenSeconds: number;
  answers: Record<string, number>;
  topicBreakdown: {
    topic: string;
    correct: number;
    total: number;
  }[];
}

export interface CollegeRecord {
  id: string;
  name: string;
  shortName: string;
  location: string;
  coordinatorName: string;
  coordinatorEmail: string;
  establishedYear: number;
  departments: string[];
  verified: boolean;
  accountStatus: AccountStatus;
}

export interface PlacementDrive {
  id: string;
  collegeId: string;
  title: string;
  driveDate: string;
  companyIds: string[];
  eligibleDepartments: string[];
  minCgpa: number;
  status: 'Upcoming' | 'Active' | 'Completed';
  registeredStudentIds: string[];
  shortlistedCount: number;
  selectedCount: number;
  description: string;
}

export interface AppNotification {
  id: string;
  recipientRole: UserRole;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  category: 'application' | 'assessment' | 'drive' | 'admin';
}

export interface ReportedItem {
  id: string;
  targetType: 'Job Posting' | 'Recruiter Profile' | 'Student Profile';
  targetName: string;
  reportedBy: string;
  reason: string;
  createdAt: string;
  status: 'Open' | 'Resolved' | 'Dismissed';
}

export interface PlatformActivity {
  id: string;
  actor: string;
  role: UserRole;
  action: string;
  timestamp: string;
}

export interface AuthSession {
  role: UserRole;
  userId: string;
  name: string;
  email: string;
  subtitle: string;
}
