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
  loginAsRole: (role: UserRole, customName?: string, customEmail?: string) => void;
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
  createJob: (job: Omit<JobListing, 'id' | 'postedAt'>) => void;
  updateJob: (jobId: string, patch: Partial<JobListing>) => void;
  deleteJob: (jobId: string) => void;
  applyToJob: (jobId: string, coverNote: string) => { ok: boolean; message: string };
  updateApplicationStatus: (appId: string, status: ApplicationStatus, interviewDate?: string) => void;
  withdrawApplication: (appId: string) => void;
  submitAssessmentAttempt: (attempt: Omit<AssessmentAttempt, 'id' | 'completedAt'>) => AssessmentAttempt;
  toggleAssessmentActive: (assessmentId: string) => void;
  addAssessment: (assessment: Omit<AssessmentItem, 'id'>) => void;
  createPlacementDrive: (drive: Omit<PlacementDrive, 'id' | 'registeredStudentIds' | 'shortlistedCount' | 'selectedCount'>) => void;
  toggleStudentEligibility: (studentId: string) => void;
  updateStudentPlacementStatus: (studentId: string, status: StudentRecord['placementStatus']) => void;
  setAccountStatus: (entity: 'student' | 'company' | 'college', id: string, status: AccountStatus) => void;
  toggleCompanyVerified: (companyId: string) => void;
  toggleCollegeVerified: (collegeId: string) => void;
  setJobApproval: (jobId: string, status: JobApprovalStatus, rejectionReason?: string) => void;
  resolveReport: (reportId: string, status: 'Resolved' | 'Dismissed') => void;
  markNotificationRead: (notifId: string) => void;
  markAllNotificationsRead: (role: UserRole) => void;
  resetDemoData: () => void;
  toasts: ToastMessage[];
  pushToast: (text: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;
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
        .select('id, role, full_name, email')
        .eq('id', user.id)
        .maybeSingle();
      if (!active) return;
      if (error || !data) {
        setSession(null);
        pushToast('Your account is signed in, but its Hirevia profile could not be loaded. Contact support.', 'error');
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
            education: Array.isArray(row.education) ? row.education as StudentRecord['education'] : [],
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
  const activeCompany =
    session?.role === 'recruiter' && liveCompany
      ? liveCompany
      : state.companies.find((c) => c.id === state.activeCompanyId) || state.companies[0];
  const activeCollege =
    session?.role === 'college' && liveCollege
      ? liveCollege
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

  const loginAsRole = (role: UserRole, customName?: string, customEmail?: string) => {
    if (role === 'student') {
      setSession({
        role: 'student',
        userId: activeStudent.id,
        name: customName || activeStudent.name,
        email: customEmail || activeStudent.email,
        subtitle: `${activeStudent.department} · ${activeStudent.collegeName}`,
      });
    } else if (role === 'recruiter') {
      setSession({
        role: 'recruiter',
        userId: activeCompany.id,
        name: customName || activeCompany.recruiterName,
        email: customEmail || activeCompany.recruiterEmail,
        subtitle: `${activeCompany.name} · Talent Acquisition`,
      });
    } else if (role === 'college') {
      setSession({
        role: 'college',
        userId: activeCollege.id,
        name: customName || activeCollege.coordinatorName,
        email: customEmail || activeCollege.coordinatorEmail,
        subtitle: `${activeCollege.name} · Placement Cell`,
      });
    } else {
      setSession({
        role: 'admin',
        userId: 'admin-1',
        name: customName || 'Platform Administrator',
        email: customEmail || 'admin@hirevia.demo',
        subtitle: 'Hirevia Trust & Operations',
      });
    }
  };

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
    if (session?.role === 'student' && liveStudent?.id === studentId) {
      const dbPatch: any = {};
      if (patch.name !== undefined) dbPatch.name = patch.name;
      if (patch.phone !== undefined) dbPatch.phone = patch.phone;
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
    if (session?.role === 'recruiter' && liveCompany?.id === companyId) {
      const dbPatch: Record<string, unknown> = {};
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

  const createJob = (job: Omit<JobListing, 'id' | 'postedAt'>) => {
    const newJob: JobListing = {
      ...job,
      id: `job-${Date.now()}`,
      postedAt: '2026-12-01',
    };
    setState((prev) => ({
      ...prev,
      jobs: [newJob, ...prev.jobs],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          recipientRole: job.approvalStatus === 'Approved' ? 'student' : 'admin',
          title:
            job.approvalStatus === 'Approved'
              ? `New Opportunity: ${job.title}`
              : `New Job Pending Review: ${job.title}`,
          message:
            job.approvalStatus === 'Approved'
              ? `${job.companyName} published a new ${job.type} opening in ${job.location}.`
              : `${job.companyName} submitted "${job.title}" for administrative compliance approval.`,
          timestamp: 'Just now',
          read: false,
          category: job.approvalStatus === 'Approved' ? 'application' : 'admin',
        },
        ...prev.notifications,
      ],
      activities: appendActivity(
        activeCompany.recruiterName,
        'recruiter',
        `Published job posting "${job.title}" (${job.approvalStatus})`,
        prev
      ),
    }));
    pushToast(
      job.approvalStatus === 'Approved'
        ? 'Job published and now visible in the Student Job Portal.'
        : 'Job submitted to Admin Approval queue.'
    );
  };

  const updateJob = (jobId: string, patch: Partial<JobListing>) => {
    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) => (j.id === jobId ? { ...j, ...patch } : j)),
    }));
    pushToast('Job listing updated.');
  };

  const deleteJob = (jobId: string) => {
    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.filter((j) => j.id !== jobId),
      applications: prev.applications.filter((a) => a.jobId !== jobId),
    }));
    pushToast('Job listing removed.', 'info');
  };

  const applyToJob = (jobId: string, coverNote: string): { ok: boolean; message: string } => {
    const exists = state.applications.some(
      (a) => a.jobId === jobId && a.studentId === activeStudent.id
    );
    if (exists) {
      return { ok: false, message: 'You have already applied to this opportunity.' };
    }
    const job = state.jobs.find((j) => j.id === jobId);
    if (!job) return { ok: false, message: 'Job posting not found.' };

    const newApp: ApplicationRecord = {
      id: `app-${Date.now()}`,
      jobId,
      studentId: activeStudent.id,
      appliedAt: '2026-12-01',
      status: 'Applied',
      coverNote: coverNote.trim() || 'Excited to contribute my engineering skills to your team.',
      updatedAt: '2026-12-01',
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

  const updateApplicationStatus = (
    appId: string,
    status: ApplicationStatus,
    interviewDate?: string
  ) => {
    const targetApp = state.applications.find((a) => a.id === appId);
    const job = state.jobs.find((j) => j.id === targetApp?.jobId);
    const student = state.students.find((s) => s.id === targetApp?.studentId);

    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === appId
          ? {
              ...a,
              status,
              interviewDate: interviewDate ?? a.interviewDate,
              updatedAt: '2026-12-01',
            }
          : a
      ),
      students:
        status === 'Selected' && student
          ? prev.students.map((s) =>
              s.id === student.id ? { ...s, placementStatus: 'Placed' } : s
            )
          : status === 'Shortlisted' || status === 'Interview Scheduled'
          ? prev.students.map((s) =>
              s.id === student?.id && s.placementStatus === 'Preparing'
                ? { ...s, placementStatus: 'Interviewing' }
                : s
            )
          : prev.students,
      notifications:
        job && student
          ? [
              {
                id: `notif-${Date.now()}`,
                recipientRole: 'student',
                title: `Application Status Updated: ${status}`,
                message: `${job.companyName} updated "${job.title}" for ${student.name} to ${status}${
                  interviewDate ? ` (${interviewDate})` : ''
                }.`,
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
  };

  const withdrawApplication = (appId: string) => {
    setState((prev) => ({
      ...prev,
      applications: prev.applications.filter((a) => a.id !== appId),
    }));
    pushToast('Application withdrawn.', 'info');
  };

  const submitAssessmentAttempt = (
    attempt: Omit<AssessmentAttempt, 'id' | 'completedAt'>
  ): AssessmentAttempt => {
    const created: AssessmentAttempt = {
      ...attempt,
      id: `att-${Date.now()}`,
      completedAt: '2026-12-01',
    };
    const pct = Math.round((attempt.score / attempt.totalQuestions) * 100);
    setState((prev) => ({
      ...prev,
      attempts: [created, ...prev.attempts],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          recipientRole: 'student',
          title: `Assessment Graded: ${attempt.assessmentTitle}`,
          message: `You scored ${attempt.score}/${attempt.totalQuestions} (${pct}%). Topic breakdown added to your readiness profile.`,
          timestamp: 'Just now',
          read: false,
          category: 'assessment',
        },
        ...prev.notifications,
      ],
      activities: appendActivity(
        activeStudent.name,
        'student',
        `Completed ${attempt.assessmentTitle} with ${pct}% score`,
        prev
      ),
    }));
    pushToast(`Assessment submitted — Score: ${attempt.score}/${attempt.totalQuestions} (${pct}%)`);
    return created;
  };

  const toggleAssessmentActive = (assessmentId: string) => {
    setState((prev) => ({
      ...prev,
      assessments: prev.assessments.map((a) =>
        a.id === assessmentId ? { ...a, isActive: !a.isActive } : a
      ),
    }));
    pushToast('Assessment visibility updated.');
  };

  const addAssessment = (assessment: Omit<AssessmentItem, 'id'>) => {
    const created: AssessmentItem = {
      ...assessment,
      id: `asm-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      assessments: [created, ...prev.assessments],
      activities: appendActivity('Platform Admin', 'admin', `Published new assessment "${created.title}"`, prev),
    }));
    pushToast(`Assessment "${created.title}" added.`);
  };

  const createPlacementDrive: AppContextValue['createPlacementDrive'] = (drive) => {
    const newDrive: PlacementDrive = {
      ...drive,
      id: `drv-${Date.now()}`,
      registeredStudentIds: [],
      shortlistedCount: 0,
      selectedCount: 0,
    };
    setState((prev) => ({
      ...prev,
      drives: [newDrive, ...prev.drives],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          recipientRole: 'student',
          title: `New Campus Drive: ${drive.title}`,
          message: `${activeCollege.shortName} scheduled a placement drive for ${drive.driveDate}.`,
          timestamp: 'Just now',
          read: false,
          category: 'drive',
        },
        ...prev.notifications,
      ],
      activities: appendActivity(
        activeCollege.coordinatorName,
        'college',
        `Created placement drive "${drive.title}"`,
        prev
      ),
    }));
    pushToast(`Placement drive "${drive.title}" created.`);
  };

  const toggleStudentEligibility = (studentId: string) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, eligibleForDrives: !s.eligibleForDrives } : s
      ),
    }));
    pushToast('Student drive eligibility updated.');
  };

  const updateStudentPlacementStatus = (
    studentId: string,
    placementStatus: StudentRecord['placementStatus']
  ) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === studentId ? { ...s, placementStatus } : s)),
    }));
    pushToast(`Student status set to ${placementStatus}.`);
  };

  const setAccountStatus = (
    entity: 'student' | 'company' | 'college',
    id: string,
    accountStatus: AccountStatus
  ) => {
    setState((prev) => ({
      ...prev,
      students:
        entity === 'student'
          ? prev.students.map((s) => (s.id === id ? { ...s, accountStatus } : s))
          : prev.students,
      companies:
        entity === 'company'
          ? prev.companies.map((c) => (c.id === id ? { ...c, accountStatus } : c))
          : prev.companies,
      colleges:
        entity === 'college'
          ? prev.colleges.map((c) => (c.id === id ? { ...c, accountStatus } : c))
          : prev.colleges,
      activities: appendActivity('Platform Admin', 'admin', `Set ${entity} account status to ${accountStatus}`, prev),
    }));
    pushToast(`Account ${accountStatus.toLowerCase()}.`);
  };

  const toggleCompanyVerified = async (companyId: string) => {
    if (session?.role !== 'admin') { pushToast('Only an authenticated platform admin can verify companies.', 'error'); return; }
    const company = state.companies.find(c => c.id === companyId);
    if (!company) return;
    const nextVerified = !company.verified;
    const { error } = await supabase.from('companies').update({ verified: nextVerified, updated_at: new Date().toISOString() }).eq('id', companyId);
    if (error) { pushToast('Company verification failed: ' + error.message, 'error'); return; }
    setState(prev => ({ ...prev, companies: prev.companies.map(c => c.id === companyId ? { ...c, verified: nextVerified } : c), activities: appendActivity(session.name, 'admin', nextVerified ? 'Verified company ' + company.name : 'Revoked company verification for ' + company.name, prev) }));
    pushToast(nextVerified ? 'Company verified successfully.' : 'Company verification revoked.');
  };

  const toggleCollegeVerified = async (collegeId: string) => {
    if (session?.role !== 'admin') { pushToast('Only an authenticated platform admin can verify colleges.', 'error'); return; }
    const college = state.colleges.find(c => c.id === collegeId);
    if (!college) return;
    const nextVerified = !college.verified;
    const { error } = await supabase.from('colleges').update({ verified: nextVerified, updated_at: new Date().toISOString() }).eq('id', collegeId);
    if (error) { pushToast('College verification failed: ' + error.message, 'error'); return; }
    setState(prev => ({ ...prev, colleges: prev.colleges.map(c => c.id === collegeId ? { ...c, verified: nextVerified } : c), activities: appendActivity(session.name, 'admin', nextVerified ? 'Verified college ' + college.name : 'Revoked college verification for ' + college.name, prev) }));
    pushToast(nextVerified ? 'College verified successfully.' : 'College verification revoked.');
  };

  const setJobApproval = (
    jobId: string,
    approvalStatus: JobApprovalStatus,
    rejectionReason?: string
  ) => {
    const job = state.jobs.find((j) => j.id === jobId);
    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) =>
        j.id === jobId
          ? {
              ...j,
              approvalStatus,
              isActive: approvalStatus === 'Approved',
              rejectionReason: approvalStatus === 'Rejected' ? rejectionReason : undefined,
            }
          : j
      ),
      notifications: job
        ? [
            {
              id: `notif-${Date.now()}`,
              recipientRole: 'recruiter',
              title: `Job ${approvalStatus}: ${job.title}`,
              message:
                approvalStatus === 'Approved'
                  ? `Your job posting "${job.title}" is now live in the Student Job Portal.`
                  : `Your job posting "${job.title}" was marked ${approvalStatus}.`,
              timestamp: 'Just now',
              read: false,
              category: 'admin',
            },
            ...prev.notifications,
          ]
        : prev.notifications,
      activities: job
        ? appendActivity('Platform Admin', 'admin', `${approvalStatus} job "${job.title}"`, prev)
        : prev.activities,
    }));
    pushToast(`Job posting ${approvalStatus.toLowerCase()}.`);
  };

  const resolveReport = (reportId: string, status: 'Resolved' | 'Dismissed') => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => (r.id === reportId ? { ...r, status } : r)),
      activities: appendActivity('Platform Admin', 'admin', `Marked moderation report as ${status}`, prev),
    }));
    pushToast(`Report marked as ${status}.`);
  };

  const markNotificationRead = (notifId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notifId ? { ...n, read: true } : n
      ),
    }));
  };

  const markAllNotificationsRead = (role: UserRole) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.recipientRole === role ? { ...n, read: true } : n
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
        notifications: session?.role === 'student' ? [] : state.notifications,
        activities: session?.role === 'student' ? [] : state.activities,
        theme,
        toggleTheme,
        setTheme,
        session,
        loginAsRole,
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
