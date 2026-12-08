import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AccountStatus,
  ApplicationRecord,
  ApplicationStatus,
  AssessmentAttempt,
  AssessmentItem,
  AuthSession,
  CollegeRecord,
  CompanyRecord,
  JobApprovalStatus,
  JobListing,
  PlacementDrive,
  PlatformActivity,
  ReportedItem,
  StudentRecord,
  ThemeMode,
  UserRole,
  AppNotification,
} from '../types';
import {
  DEMO_AVATAR_RECRUITER,
  INITIAL_ACTIVITY,
  INITIAL_APPLICATIONS,
  INITIAL_ASSESSMENTS,
  INITIAL_ATTEMPTS,
  INITIAL_COLLEGES,
  INITIAL_COMPANIES,
  INITIAL_DRIVES,
  INITIAL_JOBS,
  INITIAL_NOTIFICATIONS,
  INITIAL_REPORTS,
  INITIAL_STUDENTS,
} from '../data/mockData';
import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

interface StoredState {
  students: StudentRecord[];
  companies: CompanyRecord[];
  colleges: CollegeRecord[];
  jobs: JobListing[];
  applications: ApplicationRecord[];
  assessments: AssessmentItem[];
  attempts: AssessmentAttempt[];
  drives: PlacementDrive[];
  notifications: AppNotification[];
  reports: ReportedItem[];
  activities: PlatformActivity[];
  activeStudentId: string;
  activeCompanyId: string;
  activeCollegeId: string;
}

const STORAGE_KEY = 'hireready_prototype_state_v1';
const THEME_KEY = 'hireready_theme';

const DEFAULT_STATE: StoredState = {
  students: INITIAL_STUDENTS,
  companies: INITIAL_COMPANIES,
  colleges: INITIAL_COLLEGES,
  jobs: INITIAL_JOBS,
  applications: INITIAL_APPLICATIONS,
  assessments: INITIAL_ASSESSMENTS,
  attempts: INITIAL_ATTEMPTS,
  drives: INITIAL_DRIVES,
  notifications: INITIAL_NOTIFICATIONS,
  reports: INITIAL_REPORTS,
  activities: INITIAL_ACTIVITY,
  activeStudentId: 'stu-1',
  activeCompanyId: 'comp-1',
  activeCollegeId: 'col-1',
};

interface ToastMessage {
  id: string;
  text: string;
  variant: 'success' | 'info' | 'error';
}

interface AppContextValue extends StoredState {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  session: AuthSession | null;
  loginWithPassword: (email: string, password: string, expectedRole: UserRole) => Promise<void>;
  registerWithPassword: (payload: { role: 'student' | 'recruiter' | 'college'; name: string; email: string; password: string; organization: string; extra: string }) => Promise<{ needsEmailConfirmation: boolean }>;
  registerAccount: (payload: {
    role: 'student' | 'recruiter' | 'college';
    name: string;
    email: string;
    organization: string;
    extra: string;
  }) => void;
  logout: () => Promise<void>;
  activeStudent: StudentRecord;
  activeCompany: CompanyRecord;
  activeCollege: CollegeRecord;
  updateStudentProfile: (studentId: string, patch: Partial<StudentRecord>) => void;
  updateCompanyProfile: (companyId: string, patch: Partial<CompanyRecord>) => void;
  createJob: (job: Omit<JobListing, 'id' | 'postedAt'>) => Promise<boolean>;
  updateJob: (jobId: string, patch: Partial<JobListing>) => Promise<boolean>;
  deleteJob: (jobId: string) => Promise<boolean>;
  applyToJob: (jobId: string, coverNote: string) => Promise<{ ok: boolean; message: string }>;
  updateApplicationStatus: (appId: string, status: ApplicationStatus, interviewDate?: string) => Promise<boolean>;
  withdrawApplication: (appId: string) => Promise<boolean>;
  submitAssessmentAttempt: (attempt: Omit<AssessmentAttempt, 'id' | 'completedAt'>) => Promise<AssessmentAttempt | null>;
  toggleAssessmentActive: (assessmentId: string) => Promise<boolean>;
  addAssessment: (assessment: Omit<AssessmentItem, 'id'>) => Promise<boolean>;
  createPlacementDrive: (drive: Omit<PlacementDrive, 'id' | 'registeredStudentIds' | 'shortlistedCount' | 'selectedCount'>) => Promise<boolean>;
  toggleStudentEligibility: (studentId: string) => Promise<boolean>;
  updateStudentPlacementStatus: (studentId: string, status: StudentRecord['placementStatus']) => Promise<boolean>;
  setAccountStatus: (entity: 'student' | 'company' | 'college', id: string, status: AccountStatus) => void;
  toggleCompanyVerified: (companyId: string) => void;
  toggleCollegeVerified: (collegeId: string) => void;
  setJobApproval: (jobId: string, status: JobApprovalStatus, rejectionReason?: string) => Promise<boolean>;
  resolveReport: (reportId: string, status: 'Resolved' | 'Dismissed') => Promise<boolean>;
  markNotificationRead: (notifId: string) => Promise<void>;
  markAllNotificationsRead: (role: UserRole) => Promise<void>;
  resetDemoData: () => void;
  toasts: ToastMessage[];
  pushToast: (text: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;
}

type JobRowWithCompany = Database['public']['Tables']['jobs']['Row'] & {
  companies: Pick<Database['public']['Tables']['companies']['Row'], 'name' | 'initials'> | null;
};

function mapJobRow(row: JobRowWithCompany): JobListing {
  return {
    id: row.id,
    companyId: row.company_id,
    companyName: row.companies?.name || 'Company',
    companyInitials: row.companies?.initials || 'CO',
    title: row.title,
    type: row.type,
    workMode: row.work_mode,
    location: row.location,
    compensation: row.compensation,
    requiredSkills: row.required_skills || [],
    eligibilityCriteria: row.eligibility_criteria,
    minCgpa: Number(row.min_cgpa),
    deadline: row.deadline,
    postedAt: row.posted_at,
    description: row.description,
    responsibilities: row.responsibilities || [],
    isActive: row.is_active,
    approvalStatus: row.approval_status,
    rejectionReason: row.rejection_reason || undefined,
  };
}

type ApplicationRowWithStudent = Database['public']['Tables']['applications']['Row'] & {
  students: (Database['public']['Tables']['students']['Row'] & {
    colleges: Pick<Database['public']['Tables']['colleges']['Row'], 'name'> | null;
  }) | null;
};

function mapApplicationRow(row: Database['public']['Tables']['applications']['Row']): ApplicationRecord {
  return {
    id: row.id,
    jobId: row.job_id,
    studentId: row.student_id,
    appliedAt: row.applied_at.slice(0, 10),
    status: row.status,
    coverNote: row.cover_note,
    interviewDate: row.interview_date || undefined,
    updatedAt: row.updated_at.slice(0, 10),
  };
}

function mapStudentRow(row: ApplicationRowWithStudent['students'] & {}): StudentRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    collegeId: row.college_id,
    collegeName: row.colleges?.name || '',
    department: row.department || '',
    graduationYear: row.graduation_year ?? 0,
    cgpa: Number(row.cgpa ?? 0),
    avatarUrl: row.avatar_url || undefined,
    headline: row.headline || '',
    bio: row.bio || '',
    education: Array.isArray(row.education) ? row.education as unknown as StudentRecord['education'] : [],
    technicalSkills: row.technical_skills || [],
    softSkills: row.soft_skills || [],
    resumeFileName: row.resume_file_name || '',
    resumeUpdatedAt: row.resume_updated_at || '',
    placementStatus: row.placement_status || 'Preparing',
    eligibleForDrives: row.eligible_for_drives ?? false,
    accountStatus: row.account_status || 'Active',
    skillProgress: Array.isArray(row.skill_progress) ? row.skill_progress as StudentRecord['skillProgress'] : [],
  };
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function loadInitialState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'dark';
}


export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<StoredState>(loadInitialState);
  const [theme, setThemeState] = useState<ThemeMode>(loadInitialTheme);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [liveStudent, setLiveStudent] = useState<StudentRecord | null>(null);
  const [liveCompany, setLiveCompany] = useState<CompanyRecord | null>(null);
  const [liveCollege, setLiveCollege] = useState<CollegeRecord | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = (text: string, variant: ToastMessage['variant'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Sync theme class on <html> and persist
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Always load the live Supabase verification queues for the signed-in platform admin.
  // Key this effect by both role and user ID so it also runs after account/session changes.
  useEffect(() => {
    if (session?.role !== 'admin' || !session.userId) return;
    let cancelled = false;
    const loadGovernanceRecords = async () => {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (cancelled) return;
      if (authError || !authData.user || authData.user.id !== session.userId) {
        pushToast('Admin session could not be confirmed. Please sign out and sign in again.', 'error');
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles').select('role, account_status').eq('id', authData.user.id).maybeSingle();
      if (cancelled) return;
      if (profileError || profile?.role !== 'admin' || profile.account_status !== 'Active') {
        pushToast('Your active Admin permissions could not be confirmed. Please sign in again.', 'error');
        return;
      }

      const [{ data: companyRows, error: companyError }, { data: collegeRows, error: collegeError }] = await Promise.all([
        supabase.from('companies').select('*').order('created_at', { ascending: false }),
        supabase.from('colleges').select('*').order('created_at', { ascending: false }),
      ]);
      if (cancelled) return;
      if (companyError) {
        pushToast('Could not load companies from Supabase: ' + companyError.message, 'error');
      } else if (companyRows) {
        setState(prev => ({ ...prev, companies: companyRows.map(row => ({
          id: row.id, name: row.name, initials: row.initials, industry: row.industry, location: row.location,
          website: row.website, size: row.size, description: row.description || '', recruiterName: row.recruiter_name,
          recruiterEmail: row.recruiter_email, verified: row.verified, accountStatus: row.account_status,
        })) }));
      }
      if (collegeError) {
        pushToast('Could not load colleges from Supabase: ' + collegeError.message, 'error');
      } else if (collegeRows) {
        setState(prev => ({ ...prev, colleges: collegeRows.map(row => ({
          id: row.id, name: row.name, shortName: row.short_name, location: row.location,
          coordinatorName: row.coordinator_name || '', coordinatorEmail: row.coordinator_email || '',
          establishedYear: row.established_year || 0, departments: row.departments || [],
          verified: row.verified, accountStatus: row.account_status,
        })) }));
      }
    };
    void loadGovernanceRecords();
    return () => { cancelled = true; };
  }, [session?.role, session?.userId]);

  // Persist demo store
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  // Supabase owns session persistence. Restore the authenticated profile on startup
  // and keep the app session synchronized with sign-in/sign-out events.
  useEffect(() => {
    let active = true;
    const applyUserSession = async (user: { id: string; email?: string } | null) => {
      if (!user) {
        if (active) {
          setSession(null);
          setLiveStudent(null);
          setLiveCompany(null);
          setLiveCollege(null);
        }
        return;
      }
      setLiveStudent(null);
      setLiveCompany(null);
      setLiveCollege(null);
      const { data, error } = await supabase
        .from('profiles')
        .select('id, role, full_name, email, account_status')
        .eq('id', user.id)
        .maybeSingle();
      if (!active) return;
      if (error || !data) {
        setSession(null);
        pushToast('Your account is signed in, but its Hirevia profile could not be loaded. Contact support.', 'error');
        return;
      }
      if (data.account_status !== 'Active') {
        setSession(null);
        pushToast('This account is suspended or inactive. Contact a platform administrator.', 'error');
        return;
      }
      const role = data.role as UserRole;

      // Load the real role-specific row linked to this authenticated profile.
      if (role === 'student') {
        const { data: row, error: rowError } = await supabase
          .from('students')
          .select('*')
          .eq('profile_id', user.id)
          .maybeSingle();
        if (rowError) {
          pushToast('Your student profile record could not be loaded.', 'error');
        } else if (row) {
          let collegeName = '';
          if (row.college_id) {
            const { data: collegeRow } = await supabase
              .from('colleges')
              .select('name')
              .eq('id', row.college_id)
              .maybeSingle();
            collegeName = collegeRow?.name || '';
          }
          setLiveStudent({
            id: row.id,
            name: row.name || data.full_name,
            email: row.email || data.email,
            phone: row.phone || '',
            collegeId: row.college_id || '',
            collegeName,
            department: row.department || '',
            graduationYear: row.graduation_year ?? 0,
            cgpa: Number(row.cgpa ?? 0),
            avatarUrl: row.avatar_url || undefined,
            headline: row.headline || '',
            bio: row.bio || '',
            education: Array.isArray(row.education) ? row.education as unknown as StudentRecord['education'] : [],
            technicalSkills: row.technical_skills || [],
            softSkills: row.soft_skills || [],
            resumeFileName: row.resume_file_name || '',
            resumeUpdatedAt: row.resume_updated_at || '',
            placementStatus: row.placement_status || 'Preparing',
            eligibleForDrives: row.eligible_for_drives ?? false,
            accountStatus: row.account_status || 'Active',
            skillProgress: Array.isArray(row.skill_progress) ? row.skill_progress as StudentRecord['skillProgress'] : [],
          });
        }
      } else if (role === 'recruiter') {
        const { data: membership, error: membershipError } = await supabase
          .from('company_memberships')
          .select('company_id, companies(*)')
          .eq('profile_id', user.id)
          .maybeSingle();
        const { data: legacyRow, error: legacyError } = membership
          ? { data: null, error: null }
          : await supabase.from('companies').select('*').eq('profile_id', user.id).maybeSingle();
        const row = membership?.companies || legacyRow;
        const rowError = membershipError || legacyError;
        if (rowError) {
          pushToast('Your recruiter organization record could not be loaded.', 'error');
        } else if (row) {
          setLiveCompany({
            id: row.id,
            name: row.name,
            initials: row.initials,
            industry: row.industry,
            location: row.location,
            website: row.website,
            size: row.size,
            description: row.description || '',
            recruiterName: row.recruiter_name,
            recruiterEmail: row.recruiter_email,
            verified: row.verified,
            accountStatus: row.account_status,
          });
        }
      } else if (role === 'college') {
        const { data: row, error: rowError } = await supabase
          .from('colleges')
          .select('*')
          .eq('profile_id', user.id)
          .maybeSingle();
        if (rowError) {
          pushToast('Your college organization record could not be loaded.', 'error');
        } else if (row) {
          setLiveCollege({
            id: row.id,
            name: row.name,
            shortName: row.short_name,
            location: row.location,
            coordinatorName: row.coordinator_name || data.full_name,
            coordinatorEmail: row.coordinator_email || data.email,
            establishedYear: row.established_year ?? 0,
            departments: row.departments || [],
            verified: row.verified,
            accountStatus: row.account_status,
          });
        }
      }

      if (!active) return;
      setSession({
        role,
        userId: data.id,
        name: data.full_name || user.email || 'Hirevia user',
        email: data.email || user.email || '',
        subtitle: role === 'student' ? 'Student workspace' : role === 'recruiter' ? 'Recruiter workspace' : role === 'college' ? 'College workspace' : 'Administrator workspace',
      });
    };

    const { data: authListener } = supabase.auth.onAuthStateChange((event, authSession) => {
      if (event === 'SIGNED_OUT' || !authSession) {
        if (event === 'SIGNED_OUT') setSession(null);
        return;
      }
      // Defer Supabase data access until after the auth callback completes.
      window.setTimeout(() => { void applyUserSession(authSession.user); }, 0);
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        pushToast('Could not restore your sign-in session. Please sign in again.', 'error');
        return;
      }
      if (data.session) void applyUserSession(data.session.user);
      else if (active) setSession(null);
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);



  // Load job listings from Supabase for authenticated workspaces.
  // RLS controls which jobs each signed-in role can see.
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    setState((prev) => ({ ...prev, jobs: [] }));

    const loadJobs = async () => {
      const { data, error } = await supabase
        .from('jobs')
        .select('*, companies(name, initials)')
        .order('posted_at', { ascending: false });

      if (cancelled) return;
      if (error) {
        pushToast('Could not load job postings from Supabase: ' + error.message, 'error');
        return;
      }

      const liveJobs = (data || []).map((row) =>
        mapJobRow(row as unknown as JobRowWithCompany)
      );
      setState((prev) => ({ ...prev, jobs: liveJobs }));
    };

    void loadJobs();
    return () => {
      cancelled = true;
    };
  }, [session?.role, session?.userId]);

  // Load applications and the linked applicant profiles for the signed-in workspace.
  // The database RLS policies scope these rows to the current student, recruiter, college, or admin.
  useEffect(() => {
    if (!session) return;
    let cancelled = false;

    const loadApplications = async () => {
      const { data, error } = await supabase
        .from('applications')
        .select('*, students(*, colleges(name))')
        .order('applied_at', { ascending: false });

      if (cancelled) return;
      if (error) {
        pushToast('Could not load applications from Supabase: ' + error.message, 'error');
        return;
      }

      const rows = (data || []) as unknown as ApplicationRowWithStudent[];
      const liveApplications = rows.map((row) => mapApplicationRow(row));
      const applicantById = new Map<string, StudentRecord>();
      rows.forEach((row) => {
        if (row.students) applicantById.set(row.students.id, mapStudentRow(row.students));
      });

      setState((prev) => {
        const studentsById = new Map(prev.students.map((student) => [student.id, student]));
        applicantById.forEach((student, id) => studentsById.set(id, student));
        return {
          ...prev,
          applications: liveApplications,
          students: Array.from(studentsById.values()),
        };
      });
    };

    void loadApplications();

    // Refresh on return to the tab and periodically so recruiter status changes
    // appear in the student's tracker without requiring a manual page reload.
    const refreshOnFocus = () => { void loadApplications(); };
    const refreshTimer = window.setInterval(() => { void loadApplications(); }, 30000);
    window.addEventListener('focus', refreshOnFocus);

    return () => {
      cancelled = true;
      window.clearInterval(refreshTimer);
      window.removeEventListener('focus', refreshOnFocus);
    };
  }, [session?.role, session?.userId]);

  // Replace prototype collections with records visible to the authenticated user.
  // The UI must never present seeded demo records as live platform activity.
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    setState((prev) => ({
      ...prev,
      students: [],
      companies: [],
      colleges: [],
      applications: [],
      assessments: [],
      attempts: [],
      drives: [],
      notifications: [],
      reports: [],
      activities: [],
    }));

    const loadWorkspaceData = async () => {
      const isAdmin = session.role === 'admin';
      const isCollege = session.role === 'college';
      const isStudent = session.role === 'student';
      const shouldLoadCampusRecords = isAdmin || isCollege;

      const requests: Array<PromiseLike<any>> = [];
      const keys: string[] = [];
      const add = (key: string, request: PromiseLike<any>) => { keys.push(key); requests.push(request); };

      if (shouldLoadCampusRecords) {
        add('students', supabase.from('students').select('*, colleges(name)').order('created_at', { ascending: false }));
        add('companies', supabase.from('companies').select('*').order('created_at', { ascending: false }));
        if (isCollege) add('drives', supabase.from('placement_drives').select('*').order('drive_date', { ascending: true }));
      }
      if (isStudent || isAdmin) {
        add('assessments', supabase.from('assessments').select(isStudent ? '*' : '*, assessment_questions(*)').order('created_at', { ascending: false }));
      }
      if (isStudent && liveStudent?.id) {
        add('attempts', supabase.from('assessment_attempts').select('*, assessments(title, category)').eq('student_id', liveStudent.id).order('completed_at', { ascending: false }));
      }
      add('notifications', supabase.from('notifications').select('*').eq('recipient_profile_id', session.userId).order('created_at', { ascending: false }));
      if (isAdmin) {
        add('reports', supabase.from('reports').select('*').order('created_at', { ascending: false }));
        add('activities', supabase.from('platform_activities').select('*').order('created_at', { ascending: false }).limit(50));
      }

      const results = await Promise.all(requests);
      if (cancelled) return;
      const loaded: Record<string, any> = {};
      results.forEach((result, index) => {
        const key = keys[index];
        if (result.error) {
          pushToast(`Could not load ${key} from HireVia: ${result.error.message}`, 'error');
          return;
        }
        loaded[key] = result.data || [];
      });

      if (isStudent && loaded.assessments) {
        const questionResults = await Promise.all(loaded.assessments.map((row: any) =>
          (supabase as any).rpc('get_assessment_questions', { p_assessment_id: row.id })
        ));
        if (cancelled) return;
        loaded.assessments = loaded.assessments.map((row: any, index: number) => ({
          ...row,
          assessment_questions: (questionResults[index]?.data || []).map((question: any) => ({
            ...question,
            correct_index: -1,
            explanation: '',
          })),
        }));
        questionResults.forEach((result: any) => {
          if (result.error) pushToast('Could not load assessment questions: ' + result.error.message, 'error');
        });
      }

      setState((prev) => {
        const next = { ...prev };
        if (loaded.students) {
          next.students = loaded.students.map((row: any) => mapStudentRow(row));
        }
        if (loaded.companies) {
          next.companies = loaded.companies.map((row: any) => ({
            id: row.id, name: row.name, initials: row.initials, industry: row.industry,
            location: row.location, website: row.website, size: row.size,
            description: row.description || '', recruiterName: row.recruiter_name,
            recruiterEmail: row.recruiter_email, verified: row.verified,
            accountStatus: row.account_status,
          }));
        }
        if (loaded.drives) {
          next.drives = loaded.drives.map((row: any) => ({
            id: row.id, collegeId: row.college_id, title: row.title, driveDate: row.drive_date,
            companyIds: row.company_ids || [], eligibleDepartments: row.eligible_departments || [],
            minCgpa: Number(row.min_cgpa || 0), status: row.status,
            registeredStudentIds: row.registered_student_ids || [],
            shortlistedCount: row.shortlisted_count || 0, selectedCount: row.selected_count || 0,
            description: row.description || '',
          }));
        }
        if (loaded.assessments) {
          next.assessments = loaded.assessments.map((row: any) => ({
            id: row.id, title: row.title, category: row.category, difficulty: row.difficulty,
            durationMinutes: row.duration_minutes, description: row.description || '',
            isActive: row.is_active,
            questions: (row.assessment_questions || []).sort((a: any, b: any) => a.order_index - b.order_index).map((q: any) => ({
              id: q.id, question: q.question, codeSnippet: q.code_snippet || undefined,
              options: q.options || [], correctIndex: q.correct_index,
              explanation: q.explanation || '', topic: q.topic || 'General',
            })),
          }));
        }
        if (loaded.attempts) {
          next.attempts = loaded.attempts.map((row: any) => ({
            id: row.id, assessmentId: row.assessment_id,
            assessmentTitle: row.assessments?.title || 'Assessment',
            category: row.assessments?.category || 'Technical MCQ',
            studentId: row.student_id, completedAt: row.completed_at,
            score: row.score, totalQuestions: row.total_questions,
            timeTakenSeconds: row.time_taken_seconds, answers: row.answers || {},
            topicBreakdown: row.topic_breakdown || [],
          }));
        }
        if (loaded.notifications) {
          next.notifications = loaded.notifications.map((row: any) => ({
            id: row.id, recipientRole: row.recipient_role, title: row.title,
            message: row.message, timestamp: row.created_at, read: row.read,
            category: row.category,
          }));
        }
        if (loaded.reports) {
          next.reports = loaded.reports.map((row: any) => ({
            id: row.id, targetType: row.target_type, targetName: row.target_name,
            reportedBy: row.reported_by, reason: row.reason,
            createdAt: row.created_at, status: row.status,
          }));
        }
        if (loaded.activities) {
          next.activities = loaded.activities.map((row: any) => ({
            id: row.id, actor: row.actor, role: row.role, action: row.action,
            timestamp: row.created_at,
          }));
        }
        return next;
      });
    };

    void loadWorkspaceData();
    return () => { cancelled = true; };
  }, [session?.role, session?.userId, liveStudent?.id]);

  const toggleTheme = () => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
  };

  const storedActiveStudent =
    state.students.find((s) => s.id === state.activeStudentId) || state.students[0];

  // Real Supabase accounts must never inherit the prototype's first demo student.
  // Until the student completes onboarding and a students row exists, show a clean
  // profile tied to their authenticated profile UUID.
  const activeStudent: StudentRecord =
    session?.role === 'student' && liveStudent
      ? liveStudent
      : session?.role === 'student'
        ? {
            id: session.userId,
            name: session.name,
            email: session.email,
            phone: '',
            collegeId: '',
            collegeName: '',
            department: '',
            graduationYear: 0,
            cgpa: 0,
            headline: '',
            bio: '',
            education: [],
            technicalSkills: [],
            softSkills: [],
            resumeFileName: '',
            resumeUpdatedAt: '',
            placementStatus: 'Preparing',
            eligibleForDrives: false,
            accountStatus: 'Active',
            skillProgress: [],
          }
        : storedActiveStudent;
  // Never fall back to prototype organisations for authenticated users.
  // A missing Supabase row should look like an incomplete account, not another person's data.
  const activeCompany: CompanyRecord =
    session?.role === 'recruiter'
      ? liveCompany || {
          id: session.userId, name: '', initials: '', industry: '', location: '',
          website: '', size: '', description: '', recruiterName: session.name,
          recruiterEmail: session.email, verified: false, accountStatus: 'Active',
        }
      : state.companies.find((c) => c.id === state.activeCompanyId) || state.companies[0];
  const activeCollege: CollegeRecord =
    session?.role === 'college'
      ? liveCollege || {
          id: session.userId, name: '', shortName: '', location: '',
          coordinatorName: session.name, coordinatorEmail: session.email,
          establishedYear: 0, departments: [], verified: false, accountStatus: 'Active',
        }
      : state.colleges.find((c) => c.id === state.activeCollegeId) || state.colleges[0];

  const appendActivity = (actor: string, role: UserRole, action: string, prev: StoredState): PlatformActivity[] => [
    {
      id: `act-${Date.now()}`,
      actor,
      role,
      action,
      timestamp: 'Just now',
    },
    ...prev.activities.slice(0, 14),
  ];

  const loginWithPassword: AppContextValue['loginWithPassword'] = async (email, password, expectedRole) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
    if (!data.user) throw new Error('Sign-in did not return a user. Please try again.');
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, role, full_name, email')
      .eq('id', data.user.id)
      .maybeSingle();
    if (profileError) throw new Error(profileError.message);
    if (!profile) {
      await supabase.auth.signOut();
      throw new Error('Your account exists, but its Hirevia profile is missing. Please contact support.');
    }
    if (profile.role !== expectedRole) {
      await supabase.auth.signOut();
      throw new Error(`This account is registered as ${profile.role}, not ${expectedRole}. Choose the correct role and try again.`);
    }
    setSession({
      role: profile.role as UserRole,
      userId: profile.id,
      name: profile.full_name || data.user.email || 'Hirevia user',
      email: profile.email || data.user.email || '',
      subtitle: expectedRole === 'student' ? 'Student workspace' : expectedRole === 'recruiter' ? 'Recruiter workspace' : expectedRole === 'college' ? 'College workspace' : 'Administrator workspace',
    });
  };

  const registerWithPassword: AppContextValue['registerWithPassword'] = async ({ role, name, email, password, organization, extra }) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        // Return the confirmation link to the same app environment that initiated signup.
        // This URL must also be present in Supabase Auth > URL Configuration > Redirect URLs.
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: {
          role,
          full_name: name.trim(),
          organization: organization.trim(),
          additional_info: extra.trim(),
        },
      },
    });
    if (error) throw error;
    if (!data.user) throw new Error('Supabase did not return a user after registration.');
    return { needsEmailConfirmation: !data.session };
  };

  const registerAccount: AppContextValue['registerAccount'] = ({
    role,
    name,
    email,
    organization,
    extra,
  }) => {
    if (role === 'student') {
      const newStudent: StudentRecord = {
        id: `stu-${Date.now()}`,
        name,
        email,
        phone: '+1 (512) 555-0190',
        collegeId: 'col-1',
        collegeName: organization || 'Northbridge Institute of Technology',
        department: extra || 'Computer Science',
        graduationYear: 2026,
        cgpa: 8.5,
        headline: `${extra || 'Computer Science'} Undergraduate · Career Ready`,
        bio: 'Newly registered student profile on Hirevia.',
        education: [
          {
            degree: `B.Tech in ${extra || 'Computer Science'}`,
            institution: organization || 'Northbridge Institute of Technology',
            yearRange: '2022 - 2026',
            gpa: '8.5 / 10.0',
          },
        ],
        technicalSkills: ['TypeScript', 'React', 'Python'],
        softSkills: ['Communication', 'Teamwork'],
        resumeFileName: `${name.replace(/\s+/g, '_')}_Resume.pdf`,
        resumeUpdatedAt: 'Dec 01, 2026',
        placementStatus: 'Preparing',
        eligibleForDrives: true,
        accountStatus: 'Active',
        skillProgress: [
          { skill: 'Data Structures & Algorithms', score: 75 },
          { skill: 'Frontend Architecture (React/TS)', score: 78 },
          { skill: 'Backend & API Design', score: 72 },
          { skill: 'Database Modeling (SQL)', score: 70 },
          { skill: 'Aptitude & Quantitative Reasoning', score: 80 },
        ],
      };
      setState((prev) => ({
        ...prev,
        students: [newStudent, ...prev.students],
        activeStudentId: newStudent.id,
        activities: appendActivity(name, 'student', 'Registered a new student career profile', prev),
      }));
      setSession({
        role: 'student',
        userId: newStudent.id,
        name,
        email,
        subtitle: `${newStudent.department} · ${newStudent.collegeName}`,
      });
    } else if (role === 'recruiter') {
      const initials = (organization || 'HR')
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      const newCompany: CompanyRecord = {
        id: `comp-${Date.now()}`,
        name: organization || 'Apex Hiring Partner',
        initials,
        industry: extra || 'Software & Cloud Services',
        location: 'Austin, TX',
        website: 'https://company.example.com',
        size: '100 - 500 employees',
        description: 'Newly onboarded recruitment partner hiring graduates through Hirevia.',
        recruiterName: name,
        recruiterEmail: email,
        verified: false,
        accountStatus: 'Active',
      };
      setState((prev) => ({
        ...prev,
        companies: [newCompany, ...prev.companies],
        activeCompanyId: newCompany.id,
        activities: appendActivity(name, 'recruiter', `Onboarded recruiter workspace for ${newCompany.name}`, prev),
      }));
      setSession({
        role: 'recruiter',
        userId: newCompany.id,
        name,
        email,
        subtitle: `${newCompany.name} · Talent Acquisition`,
      });
    } else {
      const newCollege: CollegeRecord = {
        id: `col-${Date.now()}`,
        name: organization || 'Horizon Institute of Engineering',
        shortName: (organization || 'Horizon').split(' ').slice(0, 2).join(' '),
        location: extra || 'Chicago, IL',
        coordinatorName: name,
        coordinatorEmail: email,
        establishedYear: 2005,
        departments: ['Computer Science', 'Information Technology', 'Data Science'],
        verified: false,
        accountStatus: 'Active',
      };
      setState((prev) => ({
        ...prev,
        colleges: [newCollege, ...prev.colleges],
        activeCollegeId: newCollege.id,
        activities: appendActivity(name, 'college', `Registered placement portal for ${newCollege.name}`, prev),
      }));
      setSession({
        role: 'college',
        userId: newCollege.id,
        name,
        email,
        subtitle: `${newCollege.name} · Placement Cell`,
      });
    }
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setSession(null);
  };

  const updateStudentProfile = (studentId: string, patch: Partial<StudentRecord>) => {
    if (session?.role === 'student') {
      if (!liveStudent || liveStudent.id !== studentId) {
        pushToast('Your student record is still loading or is unavailable. No demo profile was changed.', 'error');
        return;
      }
      const dbPatch: any = {};
      if (patch.name !== undefined) dbPatch.name = patch.name;
      if (patch.phone !== undefined) dbPatch.phone = patch.phone;
      if (patch.avatarUrl !== undefined) dbPatch.avatar_url = patch.avatarUrl || null;
      if (patch.department !== undefined) dbPatch.department = patch.department;
      if (patch.graduationYear !== undefined) dbPatch.graduation_year = patch.graduationYear || null;
      if (patch.cgpa !== undefined) dbPatch.cgpa = patch.cgpa || null;
      if (patch.headline !== undefined) dbPatch.headline = patch.headline;
      if (patch.bio !== undefined) dbPatch.bio = patch.bio;
      if (patch.education !== undefined) dbPatch.education = patch.education;
      if (patch.technicalSkills !== undefined) dbPatch.technical_skills = patch.technicalSkills;
      if (patch.softSkills !== undefined) dbPatch.soft_skills = patch.softSkills;
      if (patch.resumeFileName !== undefined) dbPatch.resume_file_name = patch.resumeFileName;

      void supabase
        .from('students')
        .update(dbPatch)
        .eq('profile_id', session.userId)
        .then(({ error }) => {
          if (error) {
            pushToast(`Could not save student profile: ${error.message}`, 'error');
            return;
          }
          setLiveStudent((current) => current ? { ...current, ...patch } : current);
          pushToast('Student profile saved to your Hirevia account.');
        });
      return;
    }

    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === studentId ? { ...s, ...patch } : s)),
      activities: appendActivity(activeStudent.name, 'student', 'Updated student profile & career readiness details', prev),
    }));
    pushToast('Student profile saved successfully.');
  };

  const updateCompanyProfile = (companyId: string, patch: Partial<CompanyRecord>) => {
    if (session?.role === 'recruiter') {
      if (!liveCompany || liveCompany.id !== companyId) {
        pushToast('Your recruiter organisation is still loading or is unavailable. No demo organisation was changed.', 'error');
        return;
      }
      const dbPatch: Database['public']['Tables']['companies']['Update'] = {};
      if (patch.name !== undefined) dbPatch.name = patch.name;
      if (patch.industry !== undefined) dbPatch.industry = patch.industry;
      if (patch.location !== undefined) dbPatch.location = patch.location;
      if (patch.website !== undefined) dbPatch.website = patch.website;
      if (patch.size !== undefined) dbPatch.size = patch.size;
      if (patch.description !== undefined) dbPatch.description = patch.description;
      void supabase
        .from('companies')
        .update(dbPatch)
        .eq('profile_id', session.userId)
        .then(({ error }) => {
          if (error) {
            pushToast(`Could not save company profile: ${error.message}`, 'error');
            return;
          }
          setLiveCompany((current) => current ? { ...current, ...patch } : current);
          pushToast('Company profile saved to your Hirevia account.');
        });
      return;
    }

    setState((prev) => ({
      ...prev,
      companies: prev.companies.map((c) => (c.id === companyId ? { ...c, ...patch } : c)),
      activities: appendActivity(activeCompany.recruiterName, 'recruiter', `Updated ${activeCompany.name} company profile`, prev),
    }));
    pushToast('Company profile updated.');
  };

  const createJob = async (job: Omit<JobListing, 'id' | 'postedAt'>): Promise<boolean> => {
    if (session) {
      if (session.role !== 'recruiter' || !liveCompany || liveCompany.id !== job.companyId) {
        pushToast('Your signed-in recruiter account is not linked to this company.', 'error');
        return false;
      }

      const { data, error } = await supabase
        .from('jobs')
        .insert({
          company_id: liveCompany.id,
          title: job.title,
          type: job.type,
          work_mode: job.workMode,
          location: job.location,
          compensation: job.compensation,
          required_skills: job.requiredSkills,
          eligibility_criteria: job.eligibilityCriteria,
          min_cgpa: job.minCgpa,
          deadline: job.deadline,
          description: job.description,
          responsibilities: job.responsibilities,
          // Recruiter submissions always enter the admin review queue.
          // The database trigger enforces the same rule for non-admin users.
          is_active: false,
          approval_status: 'Pending',
        })
        .select('*, companies(name, initials)')
        .single();

      if (error || !data) {
        pushToast('Could not create job posting: ' + (error?.message || 'No record returned.'), 'error');
        return false;
      }

      const savedJob = mapJobRow(data as unknown as JobRowWithCompany);
      setState((prev) => ({ ...prev, jobs: [savedJob, ...prev.jobs] }));
      pushToast('Job posting saved to Supabase.');
      return true;
    }

    const newJob: JobListing = {
      ...job,
      id: `job-${Date.now()}`,
      postedAt: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({ ...prev, jobs: [newJob, ...prev.jobs] }));
    pushToast('Job posting saved.');
    return true;
  };

  const updateJob = async (jobId: string, patch: Partial<JobListing>): Promise<boolean> => {
    if (session) {
      if (session.role !== 'recruiter' || !liveCompany) {
        pushToast('Only the recruiter linked to this company can edit its job postings.', 'error');
        return false;
      }

      const dbPatch: Database['public']['Tables']['jobs']['Update'] = {
        updated_at: new Date().toISOString(),
      };
      if (patch.title !== undefined) dbPatch.title = patch.title;
      if (patch.type !== undefined) dbPatch.type = patch.type;
      if (patch.workMode !== undefined) dbPatch.work_mode = patch.workMode;
      if (patch.location !== undefined) dbPatch.location = patch.location;
      if (patch.compensation !== undefined) dbPatch.compensation = patch.compensation;
      if (patch.requiredSkills !== undefined) dbPatch.required_skills = patch.requiredSkills;
      if (patch.eligibilityCriteria !== undefined) dbPatch.eligibility_criteria = patch.eligibilityCriteria;
      if (patch.minCgpa !== undefined) dbPatch.min_cgpa = patch.minCgpa;
      if (patch.deadline !== undefined) dbPatch.deadline = patch.deadline;
      if (patch.description !== undefined) dbPatch.description = patch.description;
      if (patch.responsibilities !== undefined) dbPatch.responsibilities = patch.responsibilities;
      if (patch.isActive !== undefined) dbPatch.is_active = patch.isActive;
      if (patch.approvalStatus !== undefined) dbPatch.approval_status = patch.approvalStatus;
      if (patch.rejectionReason !== undefined) dbPatch.rejection_reason = patch.rejectionReason ?? null;

      const { data, error } = await supabase
        .from('jobs')
        .update(dbPatch)
        .eq('id', jobId)
        .eq('company_id', liveCompany.id)
        .select('*, companies(name, initials)')
        .maybeSingle();

      if (error || !data) {
        pushToast('Could not update job posting: ' + (error?.message || 'The job was not found or you do not have permission.'), 'error');
        return false;
      }

      const savedJob = mapJobRow(data as unknown as JobRowWithCompany);
      setState((prev) => ({
        ...prev,
        jobs: prev.jobs.map((job) => job.id === jobId ? savedJob : job),
      }));
      pushToast('Job posting updated in Supabase.');
      return true;
    }

    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((job) => job.id === jobId ? { ...job, ...patch } : job),
    }));
    pushToast('Job listing updated.');
    return true;
  };

  const deleteJob = async (jobId: string): Promise<boolean> => {
    if (session) {
      if (session.role !== 'recruiter' || !liveCompany) {
        pushToast('Only the recruiter linked to this company can close its job postings.', 'error');
        return false;
      }

      // Close rather than physically delete: applications and their history must be retained.
      const { data, error } = await supabase
        .from('jobs')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq('id', jobId)
        .eq('company_id', liveCompany.id)
        .select('id')
        .maybeSingle();

      if (error || !data) {
        pushToast('Could not close job posting: ' + (error?.message || 'The job was not found or you do not have permission.'), 'error');
        return false;
      }

      setState((prev) => ({
        ...prev,
        jobs: prev.jobs.map((job) => job.id === jobId ? { ...job, isActive: false } : job),
      }));
      pushToast('Job posting closed. Existing application history was retained.', 'info');
      return true;
    }

    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.filter((job) => job.id !== jobId),
      applications: prev.applications.filter((application) => application.jobId !== jobId),
    }));
    pushToast('Job listing removed.', 'info');
    return true;
  };

  const applyToJob: AppContextValue['applyToJob'] = async (jobId, coverNote) => {
    const exists = state.applications.some(
      (application) => application.jobId === jobId && application.studentId === activeStudent.id
    );
    if (exists) {
      return { ok: false, message: 'You have already applied to this opportunity.' };
    }

    const job = state.jobs.find((item) => item.id === jobId);
    if (!job) return { ok: false, message: 'Job posting not found.' };

    if (session) {
      if (session.role !== 'student' || !liveStudent || liveStudent.id !== activeStudent.id) {
        const message = 'Complete your student profile before applying to a job.';
        pushToast(message, 'error');
        return { ok: false, message };
      }
      if (liveStudent.accountStatus !== 'Active' || !liveStudent.collegeId) {
        const message = 'Your student account must have an active college-linked profile before applying.';
        pushToast(message, 'error');
        return { ok: false, message };
      }
      if (!job.isActive || job.approvalStatus !== 'Approved' || job.deadline < new Date().toISOString().slice(0, 10)) {
        const message = 'This job is no longer accepting applications.';
        pushToast(message, 'error');
        return { ok: false, message };
      }

      const { data, error } = await supabase
        .from('applications')
        .insert({
          job_id: jobId,
          student_id: liveStudent.id,
          cover_note: coverNote.trim() || 'Excited to contribute my engineering skills to your team.',
        })
        .select('*')
        .single();

      if (error || !data) {
        const message = error?.code === '23505'
          ? 'You have already applied to this opportunity.'
          : 'Could not submit your application: ' + (error?.message || 'No record returned.');
        pushToast(message, 'error');
        return { ok: false, message };
      }

      const savedApplication = mapApplicationRow(data);
      setState((prev) => ({
        ...prev,
        applications: [savedApplication, ...prev.applications.filter((item) => item.id !== savedApplication.id)],
      }));
      pushToast(`Application submitted to ${job.companyName} and saved to Supabase.`);
      return { ok: true, message: 'Application submitted.' };
    }

    const newApp: ApplicationRecord = {
      id: `app-${Date.now()}`,
      jobId,
      studentId: activeStudent.id,
      appliedAt: new Date().toISOString().slice(0, 10),
      status: 'Applied',
      coverNote: coverNote.trim() || 'Excited to contribute my engineering skills to your team.',
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    setState((prev) => ({
      ...prev,
      applications: [newApp, ...prev.applications],
      notifications: [
        {
          id: `notif-${Date.now()}-r`,
          recipientRole: 'recruiter',
          title: `New Application for ${job.title}`,
          message: `${activeStudent.name} (${activeStudent.collegeName}) applied to ${job.title}.`,
          timestamp: 'Just now',
          read: false,
          category: 'application',
        },
        {
          id: `notif-${Date.now()}-s`,
          recipientRole: 'student',
          title: `Application Submitted: ${job.companyName}`,
          message: `Your application for ${job.title} has been transmitted to ${job.companyName}.`,
          timestamp: 'Just now',
          read: false,
          category: 'application',
        },
        ...prev.notifications,
      ],
      activities: appendActivity(
        activeStudent.name,
        'student',
        `Applied to ${job.title} at ${job.companyName}`,
        prev
      ),
    }));
    pushToast(`Application submitted to ${job.companyName}.`);
    return { ok: true, message: 'Application submitted.' };
  };

  const updateApplicationStatus: AppContextValue['updateApplicationStatus'] = async (
    appId,
    status,
    interviewDate
  ) => {
    if (session) {
      if (session.role !== 'recruiter' && session.role !== 'admin') {
        pushToast('Only the recruiter responsible for this job can update its application status.', 'error');
        return false;
      }

      const target = state.applications.find((application) => application.id === appId);
      const targetJob = state.jobs.find((job) => job.id === target?.jobId);
      if (!target || !targetJob) {
        pushToast('Application not found. Refresh the page and try again.', 'error');
        return false;
      }
      if (session.role === 'recruiter' && (!liveCompany || targetJob.companyId !== liveCompany.id)) {
        pushToast('You do not have permission to update this application.', 'error');
        return false;
      }

      const dbPatch: Database['public']['Tables']['applications']['Update'] = { status };
      if (interviewDate !== undefined) dbPatch.interview_date = interviewDate;

      const { data, error } = await supabase
        .from('applications')
        .update(dbPatch)
        .eq('id', appId)
        .select('*')
        .maybeSingle();

      if (error || !data) {
        pushToast('Could not update application status: ' + (error?.message || 'The application was not found or permission was denied.'), 'error');
        return false;
      }

      const savedApplication = mapApplicationRow(data);
      setState((prev) => ({
        ...prev,
        applications: prev.applications.map((application) =>
          application.id === appId ? savedApplication : application
        ),
      }));
      pushToast(`Application status updated to ${status} in Supabase.`);
      return true;
    }

    const targetApp = state.applications.find((application) => application.id === appId);
    const job = state.jobs.find((item) => item.id === targetApp?.jobId);
    const student = state.students.find((item) => item.id === targetApp?.studentId);

    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((application) =>
        application.id === appId
          ? {
              ...application,
              status,
              interviewDate: interviewDate ?? application.interviewDate,
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : application
      ),
      students:
        (status === 'Selected' || status === 'Accepted') && student
          ? prev.students.map((item) =>
              item.id === student.id ? { ...item, placementStatus: 'Placed' } : item
            )
          : status === 'Shortlisted' || status === 'Interview Scheduled'
          ? prev.students.map((item) =>
              item.id === student?.id && item.placementStatus === 'Preparing'
                ? { ...item, placementStatus: 'Interviewing' }
                : item
            )
          : prev.students,
      notifications:
        job && student
          ? [
              {
                id: `notif-${Date.now()}`,
                recipientRole: 'student',
                title: `Application Status Updated: ${status}`,
                message: `${job.companyName} updated "${job.title}" for ${student.name} to ${status}${interviewDate ? ` (${interviewDate})` : ''}.`,
                timestamp: 'Just now',
                read: false,
                category: 'application',
              },
              ...prev.notifications,
            ]
          : prev.notifications,
      activities:
        job && student
          ? appendActivity(
              activeCompany.recruiterName,
              'recruiter',
              `Moved ${student.name} to ${status} for ${job.title}`,
              prev
            )
          : prev.activities,
    }));
    pushToast(`Candidate status updated to ${status}.`);
    return true;
  };

  const withdrawApplication: AppContextValue['withdrawApplication'] = async (appId) => {
    if (session) {
      if (session.role !== 'student' || !liveStudent) {
        pushToast('Only the student who submitted this application can withdraw it.', 'error');
        return false;
      }

      const { data, error } = await supabase
        .from('applications')
        .delete()
        .eq('id', appId)
        .eq('student_id', liveStudent.id)
        .select('id')
        .maybeSingle();

      if (error || !data) {
        pushToast('Could not withdraw application: ' + (error?.message || 'The application was not found or permission was denied.'), 'error');
        return false;
      }

      setState((prev) => ({
        ...prev,
        applications: prev.applications.filter((application) => application.id !== appId),
      }));
      pushToast('Application withdrawn from Supabase.', 'info');
      return true;
    }

    setState((prev) => ({
      ...prev,
      applications: prev.applications.filter((application) => application.id !== appId),
    }));
    pushToast('Application withdrawn.', 'info');
    return true;
  };

  const submitAssessmentAttempt = async (
    attempt: Omit<AssessmentAttempt, 'id' | 'completedAt'>
  ): Promise<AssessmentAttempt | null> => {
    if (session) {
      if (session.role !== 'student' || !liveStudent || liveStudent.id !== attempt.studentId) {
        pushToast('Only the signed-in student can submit this assessment.', 'error');
        return null;
      }
      const assessment = state.assessments.find((item) => item.id === attempt.assessmentId && item.isActive);
      if (!assessment) {
        pushToast('This assessment is no longer available. Refresh the assessment centre.', 'error');
        return null;
      }
      const { data, error } = await (supabase as any).rpc('submit_assessment_attempt', {
        p_assessment_id: attempt.assessmentId,
        p_answers: attempt.answers,
        p_time_taken_seconds: attempt.timeTakenSeconds,
      });
      if (error || !data) {
        pushToast('Assessment could not be saved: ' + (error?.message || 'No attempt record returned.'), 'error');
        return null;
      }
      const saved = data as Database['public']['Tables']['assessment_attempts']['Row'];
      const created: AssessmentAttempt = {
        ...attempt,
        id: saved.id,
        score: saved.score,
        totalQuestions: saved.total_questions,
        timeTakenSeconds: saved.time_taken_seconds,
        answers: saved.answers as Record<string, number>,
        topicBreakdown: saved.topic_breakdown as AssessmentAttempt['topicBreakdown'],
        completedAt: saved.completed_at,
      };
      setState((prev) => ({ ...prev, attempts: [created, ...prev.attempts] }));
      const pct = Math.round((created.score / Math.max(1, created.totalQuestions)) * 100);
      pushToast(`Assessment submitted and saved — Score: ${created.score}/${created.totalQuestions} (${pct}%).`);
      return created;
    }

    const created: AssessmentAttempt = {
      ...attempt,
      id: `att-${Date.now()}`,
      completedAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, attempts: [created, ...prev.attempts] }));
    pushToast(`Assessment submitted — Score: ${created.score}/${created.totalQuestions}.`);
    return created;
  };

  const toggleAssessmentActive = async (assessmentId: string): Promise<boolean> => {
    const current = state.assessments.find((item) => item.id === assessmentId);
    if (!current) return false;
    const nextActive = !current.isActive;
    if (session) {
      if (session.role !== 'admin') {
        pushToast('Only a platform administrator can change assessment visibility.', 'error');
        return false;
      }
      const { error } = await supabase.from('assessments')
        .update({ is_active: nextActive, updated_at: new Date().toISOString() })
        .eq('id', assessmentId);
      if (error) {
        pushToast('Assessment visibility was not saved: ' + error.message, 'error');
        return false;
      }
    }
    setState((prev) => ({
      ...prev,
      assessments: prev.assessments.map((item) => item.id === assessmentId ? { ...item, isActive: nextActive } : item),
    }));
    pushToast('Assessment visibility updated.');
    return true;
  };

  const addAssessment = async (assessment: Omit<AssessmentItem, 'id'>): Promise<boolean> => {
    if (session) {
      if (session.role !== 'admin') {
        pushToast('Only a platform administrator can publish assessments.', 'error');
        return false;
      }
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user || authData.user.id !== session.userId) {
        pushToast('Your administrator session could not be confirmed.', 'error');
        return false;
      }
      const { data: profile } = await supabase.from('profiles')
        .select('role, account_status').eq('id', authData.user.id).maybeSingle();
      if (profile?.role !== 'admin' || profile.account_status !== 'Active') {
        pushToast('An active administrator account is required to publish assessments.', 'error');
        return false;
      }
      const { data: createdRow, error: assessmentError } = await supabase.from('assessments').insert({
        title: assessment.title,
        category: assessment.category,
        difficulty: assessment.difficulty,
        duration_minutes: assessment.durationMinutes,
        description: assessment.description,
        is_active: assessment.isActive,
      }).select('*').single();
      if (assessmentError || !createdRow) {
        pushToast('Assessment could not be published: ' + (assessmentError?.message || 'No record returned.'), 'error');
        return false;
      }
      const questionRows = assessment.questions.map((question, index) => ({
        assessment_id: createdRow.id,
        question: question.question,
        code_snippet: question.codeSnippet || null,
        options: question.options,
        correct_index: question.correctIndex,
        explanation: question.explanation,
        topic: question.topic,
        order_index: index,
      }));
      const { data: savedQuestions, error: questionError } = await supabase.from('assessment_questions')
        .insert(questionRows).select('*');
      if (questionError || !savedQuestions) {
        await supabase.from('assessments').delete().eq('id', createdRow.id);
        pushToast('Assessment question could not be saved; the incomplete assessment was rolled back. ' + (questionError?.message || ''), 'error');
        return false;
      }
      const created: AssessmentItem = {
        id: createdRow.id,
        title: createdRow.title,
        category: createdRow.category,
        difficulty: createdRow.difficulty,
        durationMinutes: createdRow.duration_minutes,
        description: createdRow.description,
        isActive: createdRow.is_active,
        questions: savedQuestions.map((row) => ({
          id: row.id,
          question: row.question,
          codeSnippet: row.code_snippet || undefined,
          options: row.options,
          correctIndex: row.correct_index,
          explanation: row.explanation,
          topic: row.topic,
        })),
      };
      setState((prev) => ({ ...prev, assessments: [created, ...prev.assessments] }));
      pushToast(`Assessment "${created.title}" published and saved.`);
      return true;
    }

    const created: AssessmentItem = { ...assessment, id: `asm-${Date.now()}` };
    setState((prev) => ({ ...prev, assessments: [created, ...prev.assessments] }));
    pushToast(`Assessment "${created.title}" added.`);
    return true;
  };

  const createPlacementDrive: AppContextValue['createPlacementDrive'] = async (drive) => {
    if (session) {
      if (session.role !== 'college' || !liveCollege || liveCollege.id !== drive.collegeId) {
        pushToast('Only the signed-in college can create its placement drives.', 'error');
        return false;
      }
      const { data, error } = await supabase.from('placement_drives').insert({
        college_id: liveCollege.id,
        title: drive.title,
        drive_date: drive.driveDate,
        company_ids: drive.companyIds,
        eligible_departments: drive.eligibleDepartments,
        min_cgpa: drive.minCgpa,
        status: drive.status,
        description: drive.description,
      }).select('*').single();
      if (error || !data) {
        pushToast('Placement drive was not saved: ' + (error?.message || 'No record returned.'), 'error');
        return false;
      }
      const created: PlacementDrive = {
        id: data.id,
        collegeId: data.college_id,
        title: data.title,
        driveDate: data.drive_date,
        companyIds: data.company_ids || [],
        eligibleDepartments: data.eligible_departments || [],
        minCgpa: Number(data.min_cgpa),
        status: data.status,
        registeredStudentIds: data.registered_student_ids || [],
        shortlistedCount: data.shortlisted_count || 0,
        selectedCount: data.selected_count || 0,
        description: data.description || '',
      };
      setState((prev) => ({ ...prev, drives: [created, ...prev.drives] }));
      pushToast('Placement drive created and saved to HireVia.');
      return true;
    }

    const created: PlacementDrive = {
      ...drive,
      id: `drv-${Date.now()}`,
      registeredStudentIds: [],
      shortlistedCount: 0,
      selectedCount: 0,
    };
    setState((prev) => ({ ...prev, drives: [created, ...prev.drives] }));
    pushToast(`Placement drive "${drive.title}" created.`);
    return true;
  };

  const toggleStudentEligibility = async (studentId: string): Promise<boolean> => {
    const student = state.students.find((item) => item.id === studentId);
    if (!student) {
      pushToast('Student record not found. Refresh the workspace and try again.', 'error');
      return false;
    }
    const nextEligible = !student.eligibleForDrives;
    if (session) {
      if (session.role !== 'college' && session.role !== 'admin') {
        pushToast('Only the college workspace or an administrator can change drive eligibility.', 'error');
        return false;
      }
      const { data, error } = await supabase.from('students')
        .update({ eligible_for_drives: nextEligible, updated_at: new Date().toISOString() })
        .eq('id', studentId).select('id').maybeSingle();
      if (error || !data) {
        pushToast('Student eligibility was not saved: ' + (error?.message || 'Permission denied or student not found.'), 'error');
        return false;
      }
    }
    setState((prev) => ({
      ...prev,
      students: prev.students.map((item) => item.id === studentId ? { ...item, eligibleForDrives: nextEligible } : item),
    }));
    pushToast('Student drive eligibility updated.');
    return true;
  };

  const updateStudentPlacementStatus = async (
    studentId: string,
    placementStatus: StudentRecord['placementStatus']
  ): Promise<boolean> => {
    if (session) {
      if (session.role !== 'college' && session.role !== 'admin') {
        pushToast('Only the college workspace or an administrator can update placement status.', 'error');
        return false;
      }
      const { data, error } = await supabase.from('students')
        .update({ placement_status: placementStatus, updated_at: new Date().toISOString() })
        .eq('id', studentId).select('id').maybeSingle();
      if (error || !data) {
        pushToast('Placement status was not saved: ' + (error?.message || 'Permission denied or student not found.'), 'error');
        return false;
      }
    }
    setState((prev) => ({
      ...prev,
      students: prev.students.map((item) => item.id === studentId ? { ...item, placementStatus } : item),
    }));
    pushToast(`Student status set to ${placementStatus}.`);
    return true;
  };

  const setAccountStatus = async (
    entity: 'student' | 'company' | 'college',
    id: string,
    accountStatus: AccountStatus
  ) => {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user || session?.role !== 'admin' || session.userId !== authData.user.id) {
      pushToast('Only a confirmed administrator can change account status.', 'error');
      return;
    }
    const { data: adminProfile, error: adminError } = await supabase
      .from('profiles').select('role, account_status').eq('id', authData.user.id).maybeSingle();
    if (adminError || adminProfile?.role !== 'admin' || adminProfile.account_status !== 'Active') {
      pushToast('Active administrator permissions could not be confirmed.', 'error');
      return;
    }

    let table: 'students' | 'companies' | 'colleges' = entity === 'student' ? 'students' : entity === 'company' ? 'companies' : 'colleges';
    const { data: target, error: targetError } = await (supabase as any)
      .from(table).select('id, profile_id, name').eq('id', id).maybeSingle();
    if (targetError || !target) {
      pushToast('Could not find the account to update: ' + (targetError?.message || 'Record not found.'), 'error');
      return;
    }

    const { error: updateError } = await (supabase as any).from(table)
      .update({ account_status: accountStatus, updated_at: new Date().toISOString() }).eq('id', id);
    if (updateError) {
      pushToast('Account status was not saved: ' + updateError.message, 'error');
      return;
    }

    let affectedProfileIds: string[] = target.profile_id ? [target.profile_id] : [];
    if (entity === 'company') {
      const { data: memberships, error: membershipError } = await supabase
        .from('company_memberships').select('profile_id').eq('company_id', id);
      if (membershipError) {
        pushToast('Company status saved, but recruiter profile access could not be synchronized: ' + membershipError.message, 'error');
      } else {
        affectedProfileIds = [...new Set([...affectedProfileIds, ...(memberships || []).map((m) => m.profile_id)])];
      }
    }
    if (affectedProfileIds.length) {
      const { error: profileUpdateError } = await supabase.from('profiles')
        .update({ account_status: accountStatus, updated_at: new Date().toISOString() })
        .in('id', affectedProfileIds);
      if (profileUpdateError) {
        pushToast('Organization status saved, but linked sign-in access could not be synchronized: ' + profileUpdateError.message, 'error');
        return;
      }
    }

    const action = `${accountStatus === 'Suspended' ? 'Suspended' : 'Activated'} ${entity} account "${target.name}" (record ${id})`;
    const { error: auditError } = await supabase.from('platform_activities').insert({
      actor_profile_id: authData.user.id, actor: session.name, role: 'admin', action,
    });
    setState((prev) => ({
      ...prev,
      students: entity === 'student' ? prev.students.map((s) => s.id === id ? { ...s, accountStatus } : s) : prev.students,
      companies: entity === 'company' ? prev.companies.map((v) => v.id === id ? { ...v, accountStatus } : v) : prev.companies,
      colleges: entity === 'college' ? prev.colleges.map((v) => v.id === id ? { ...v, accountStatus } : v) : prev.colleges,
      activities: appendActivity(session.name, 'admin', action, prev),
    }));
    if (auditError) pushToast('Account status saved, but audit logging failed: ' + auditError.message, 'error');
    else pushToast(`Account ${accountStatus.toLowerCase()} and linked sign-in access updated.`);
  };

  const toggleCompanyVerified = async (companyId: string) => {
    if (session?.role !== 'admin') { pushToast('Only an authenticated platform admin can verify companies.', 'error'); return; }
    const company = state.companies.find(c => c.id === companyId);
    if (!company) return;
    const nextVerified = !company.verified;
    const { error } = await supabase.from('companies').update({ verified: nextVerified, updated_at: new Date().toISOString() }).eq('id', companyId);
    if (error) { pushToast('Company verification failed: ' + error.message, 'error'); return; }
    const { data: authData } = await supabase.auth.getUser();
    const auditAction = (nextVerified ? 'Verified company ' : 'Revoked company verification for ') + company.name + ' (company ' + companyId + ')';
    const { error: auditError } = await supabase.from('platform_activities').insert({
      actor_profile_id: authData.user?.id || session.userId, actor: session.name, role: 'admin', action: auditAction,
    });
    setState(prev => ({ ...prev, companies: prev.companies.map(c => c.id === companyId ? { ...c, verified: nextVerified } : c), activities: appendActivity(session.name, 'admin', auditAction, prev) }));
    if (auditError) pushToast('Company verification saved, but audit logging failed: ' + auditError.message, 'error');
    else pushToast(nextVerified ? 'Company verified successfully.' : 'Company verification revoked.');
  };

  const toggleCollegeVerified = async (collegeId: string) => {
    if (session?.role !== 'admin') { pushToast('Only an authenticated platform admin can verify colleges.', 'error'); return; }
    const college = state.colleges.find(c => c.id === collegeId);
    if (!college) return;
    const nextVerified = !college.verified;
    const { error } = await supabase.from('colleges').update({ verified: nextVerified, updated_at: new Date().toISOString() }).eq('id', collegeId);
    if (error) { pushToast('College verification failed: ' + error.message, 'error'); return; }
    const { data: authData } = await supabase.auth.getUser();
    const auditAction = (nextVerified ? 'Verified college ' : 'Revoked college verification for ') + college.name + ' (college ' + collegeId + ')';
    const { error: auditError } = await supabase.from('platform_activities').insert({
      actor_profile_id: authData.user?.id || session.userId, actor: session.name, role: 'admin', action: auditAction,
    });
    setState(prev => ({ ...prev, colleges: prev.colleges.map(c => c.id === collegeId ? { ...c, verified: nextVerified } : c), activities: appendActivity(session.name, 'admin', auditAction, prev) }));
    if (auditError) pushToast('College verification saved, but audit logging failed: ' + auditError.message, 'error');
    else pushToast(nextVerified ? 'College verified successfully.' : 'College verification revoked.');
  };

  const setJobApproval = async (
    jobId: string,
    approvalStatus: JobApprovalStatus,
    rejectionReason?: string
  ): Promise<boolean> => {
    if (session) {
      if (session.role !== 'admin') {
        pushToast('Only an authenticated platform admin can review job postings.', 'error');
        return false;
      }

      const { data, error } = await supabase
        .from('jobs')
        .update({
          approval_status: approvalStatus,
          is_active: approvalStatus === 'Approved',
          rejection_reason: approvalStatus === 'Rejected' ? rejectionReason || null : null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', jobId)
        .select('*, companies(name, initials)')
        .maybeSingle();

      if (error || !data) {
        pushToast('Could not update job approval: ' + (error?.message || 'The job was not found or you do not have permission.'), 'error');
        return false;
      }

      const savedJob = mapJobRow(data as unknown as JobRowWithCompany);
      const { data: authData } = await supabase.auth.getUser();
      const { error: auditError } = await supabase.from('platform_activities').insert({
        actor_profile_id: authData.user?.id || session.userId,
        actor: session.name,
        role: 'admin',
        action: `${approvalStatus} job "${savedJob.title}" (job ${jobId})`,
      });
      setState((prev) => ({
        ...prev,
        jobs: prev.jobs.map((job) => job.id === jobId ? savedJob : job),
      }));
      if (auditError) pushToast('Job status saved, but audit logging failed: ' + auditError.message, 'error');
      else pushToast(`Job posting ${approvalStatus.toLowerCase()} and audit event saved.`);
      return true;
    }

    const job = state.jobs.find((item) => item.id === jobId);
    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((item) => item.id === jobId
        ? {
            ...item,
            approvalStatus,
            isActive: approvalStatus === 'Approved',
            rejectionReason: approvalStatus === 'Rejected' ? rejectionReason : undefined,
          }
        : item),
      notifications: job
        ? [{
            id: `notif-${Date.now()}`,
            recipientRole: 'recruiter',
            title: `Job ${approvalStatus}: ${job.title}`,
            message: approvalStatus === 'Approved'
              ? `Your job posting "${job.title}" is now live in the Student Job Portal.`
              : `Your job posting "${job.title}" was marked ${approvalStatus}.`,
            timestamp: 'Just now',
            read: false,
            category: 'admin',
          }, ...prev.notifications]
        : prev.notifications,
      activities: job
        ? appendActivity('Platform Admin', 'admin', `${approvalStatus} job "${job.title}"`, prev)
        : prev.activities,
    }));
    pushToast(`Job posting ${approvalStatus.toLowerCase()}.`);
    return true;
  };

  const resolveReport = async (reportId: string, status: 'Resolved' | 'Dismissed'): Promise<boolean> => {
    if (session) {
      if (session.role !== 'admin') {
        pushToast('Only a platform administrator can resolve reports.', 'error');
        return false;
      }
      const { error } = await supabase.from('reports')
        .update({ status, updated_at: new Date().toISOString() }).eq('id', reportId);
      if (error) {
        pushToast('Report status was not saved: ' + error.message, 'error');
        return false;
      }
    }
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((report) => report.id === reportId ? { ...report, status } : report),
      activities: appendActivity(session?.name || 'Platform Admin', 'admin', `Marked moderation report as ${status}`, prev),
    }));
    pushToast(`Report marked as ${status}.`);
    return true;
  };

  const markNotificationRead = async (notifId: string): Promise<void> => {
    if (session) {
      const { error } = await supabase.from('notifications')
        .update({ read: true, updated_at: new Date().toISOString() })
        .eq('id', notifId).eq('recipient_profile_id', session.userId);
      if (error) {
        pushToast('Could not update notification: ' + error.message, 'error');
        return;
      }
    }
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((notification) =>
        notification.id === notifId ? { ...notification, read: true } : notification
      ),
    }));
  };

  const markAllNotificationsRead = async (role: UserRole): Promise<void> => {
    if (session) {
      if (session.role !== role) return;
      const { error } = await supabase.from('notifications')
        .update({ read: true, updated_at: new Date().toISOString() })
        .eq('recipient_profile_id', session.userId).eq('read', false);
      if (error) {
        pushToast('Could not update notifications: ' + error.message, 'error');
        return;
      }
    }
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((notification) =>
        notification.recipientRole === role ? { ...notification, read: true } : notification
      ),
    }));
    pushToast('All notifications marked as read.', 'info');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(DEFAULT_STATE);
    pushToast('Demonstration data restored to default snapshot.', 'info');
  };

  // Expose recruiter avatar reference cleanly for components
  void DEMO_AVATAR_RECRUITER;

  return (
    <AppContext.Provider
      value={{
        ...state,
        // Do not show demo-only activity/notifications to a newly registered real student.
        notifications: state.notifications,
        activities: session?.role === 'student' ? [] : state.activities,
        theme,
        toggleTheme,
        setTheme,
        session,
        loginWithPassword,
        registerWithPassword,
        registerAccount,
        logout,
        activeStudent,
        activeCompany,
        activeCollege,
        updateStudentProfile,
        updateCompanyProfile,
        createJob,
        updateJob,
        deleteJob,
        applyToJob,
        updateApplicationStatus,
        withdrawApplication,
        submitAssessmentAttempt,
        toggleAssessmentActive,
        addAssessment,
        createPlacementDrive,
        toggleStudentEligibility,
        updateStudentPlacementStatus,
        setAccountStatus,
        toggleCompanyVerified,
        toggleCollegeVerified,
        setJobApproval,
        resolveReport,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoData,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
