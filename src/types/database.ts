export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type DbUserRole = 'student' | 'recruiter' | 'college' | 'admin';
export type DbAccountStatus = 'Active' | 'Suspended';
export type DbPlacementStatus = 'Preparing' | 'Interviewing' | 'Placed';
export type DbJobType = 'Full-Time' | 'Internship';
export type DbWorkMode = 'Remote' | 'Hybrid' | 'On-site';
export type DbJobApprovalStatus = 'Approved' | 'Pending' | 'Rejected';
export type DbApplicationStatus =
  | 'Applied'
  | 'Under Review'
  | 'Shortlisted'
  | 'Interview Scheduled'
  | 'Selected'
  | 'Accepted'
  | 'Rejected';
export type DbAssessmentCategory = 'Aptitude' | 'Technical MCQ' | 'Programming';
export type DbDifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type DbDriveStatus = 'Upcoming' | 'Active' | 'Completed';
export type DbNotificationCategory = 'application' | 'assessment' | 'drive' | 'admin';
export type DbReportTargetType = 'Job Posting' | 'Recruiter Profile' | 'Student Profile';
export type DbReportStatus = 'Open' | 'Resolved' | 'Dismissed';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          role: DbUserRole;
          full_name: string;
          email: string;
          avatar_url: string | null;
          account_status: DbAccountStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          role?: DbUserRole;
          full_name: string;
          email: string;
          avatar_url?: string | null;
          account_status?: DbAccountStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          role?: DbUserRole;
          full_name?: string;
          email?: string;
          avatar_url?: string | null;
          account_status?: DbAccountStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      colleges: {
        Row: {
          id: string;
          profile_id: string | null;
          name: string;
          short_name: string;
          location: string;
          coordinator_name: string;
          coordinator_email: string;
          established_year: number;
          departments: string[];
          verified: boolean;
          account_status: DbAccountStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id?: string | null;
          name: string;
          short_name: string;
          location: string;
          coordinator_name: string;
          coordinator_email: string;
          established_year: number;
          departments?: string[];
          verified?: boolean;
          account_status?: DbAccountStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string | null;
          name?: string;
          short_name?: string;
          location?: string;
          coordinator_name?: string;
          coordinator_email?: string;
          established_year?: number;
          departments?: string[];
          verified?: boolean;
          account_status?: DbAccountStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'colleges_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      companies: {
        Row: {
          id: string;
          profile_id: string | null;
          name: string;
          initials: string;
          industry: string;
          location: string;
          website: string;
          size: string;
          description: string;
          recruiter_name: string;
          recruiter_email: string;
          verified: boolean;
          account_status: DbAccountStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id?: string | null;
          name: string;
          initials: string;
          industry: string;
          location: string;
          website: string;
          size: string;
          description?: string;
          recruiter_name: string;
          recruiter_email: string;
          verified?: boolean;
          account_status?: DbAccountStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string | null;
          name?: string;
          initials?: string;
          industry?: string;
          location?: string;
          website?: string;
          size?: string;
          description?: string;
          recruiter_name?: string;
          recruiter_email?: string;
          verified?: boolean;
          account_status?: DbAccountStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'companies_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      company_memberships: {
        Row: {
          id: string;
          company_id: string;
          profile_id: string;
          membership_role: 'owner' | 'recruiter';
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          profile_id: string;
          membership_role?: 'owner' | 'recruiter';
          created_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          profile_id?: string;
          membership_role?: 'owner' | 'recruiter';
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'company_memberships_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'company_memberships_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
ype Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type DbUserRole = 'student' | 'recruiter' | 'college' | 'admin';
export type DbAccountStatus = 'Active' | 'Suspended';
export type DbPlacementStatus = 'Preparing' | 'Interviewing' | 'Placed';
export type DbJobType = 'Full-Time' | 'Internship';
export type DbWorkMode = 'Remote' | 'Hybrid' | 'On-site';
export type DbJobApprovalStatus = 'Approved' | 'Pending' | 'Rejected';
export type DbApplicationStatus =
  | 'Applied'
  | 'Under Review'
  | 'Shortlisted'
  | 'Interview Scheduled'
  | 'Selected'
  | 'Accepted'
  | 'Rejected';
export type DbAssessmentCategory = 'Aptitude' | 'Technical MCQ' | 'Programming';
export type DbDifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type DbDriveStatus = 'Upcoming' | 'Active' | 'Completed';
export type DbNotificationCategory = 'application' | 'assessment' | 'drive' | 'admin';
export type DbReportTargetType = 'Job Posting' | 'Recruiter Profile' | 'Student Profile';
export type DbReportStatus = 'Open' | 'Resolved' | 'Dismissed';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          role: DbUserRole;
          full_name: string;
          email: string;
          avatar_url: string | null;
          account_status: DbAccountStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          role?: DbUserRole;
          full_name: string;
          email: string;
          avatar_url?: string | null;
          account_status?: DbAccountStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          role?: DbUserRole;
          full_name?: string;
          email?: string;
          avatar_url?: string | null;
          account_status?: DbAccountStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      colleges: {
        Row: {
          id: string;
          profile_id: string | null;
          name: string;
          short_name: string;
          location: string;
          coordinator_name: string;
          coordinator_email: string;
          established_year: number;
          departments: string[];
          verified: boolean;
          account_status: DbAccountStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id?: string | null;
          name: string;
          short_name: string;
          location: string;
          coordinator_name: string;
          coordinator_email: string;
          established_year: number;
          departments?: string[];
          verified?: boolean;
          account_status?: DbAccountStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string | null;
          name?: string;
          short_name?: string;
          location?: string;
          coordinator_name?: string;
          coordinator_email?: string;
          established_year?: number;
          departments?: string[];
          verified?: boolean;
          account_status?: DbAccountStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'colleges_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      companies: {
        Row: {
          id: string;
          profile_id: string | null;
          name: string;
          initials: string;
          industry: string;
          location: string;
          website: string;
          size: string;
          description: string;
          recruiter_name: string;
          recruiter_email: string;
          verified: boolean;
          account_status: DbAccountStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id?: string | null;
          name: string;
          initials: string;
          industry: string;
          location: string;
          website: string;
          size: string;
          description?: string;
          recruiter_name: string;
          recruiter_email: string;
          verified?: boolean;
          account_status?: DbAccountStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string | null;
          name?: string;
          initials?: string;
          industry?: string;
          location?: string;
          website?: string;
          size?: string;
          description?: string;
          recruiter_name?: string;
          recruiter_email?: string;
          verified?: boolean;
          account_status?: DbAccountStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'companies_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      company_memberships: {
        Row: {
          id: string;
          company_id: string;
          profile_id: string;
          membership_role: 'owner' | 'recruiter';
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          profile_id: string;
          membership_role?: 'owner' | 'recruiter';
          created_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          profile_id?: string;
          membership_role?: 'owner' | 'recruiter';
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'company_memberships_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'company_memberships_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      students: {
        Row: {
          id: string;
          profile_id: string | null;
          college_id: string | null;
          name: string;
          email: string;
          phone: string;
          department: string;
          graduation_year: number | null;
          cgpa: number | null;
          avatar_url: string | null;
          headline: string;
          bio: string;
          education: Json;
          technical_skills: string[];
          soft_skills: string[];
          resume_file_name: string;
          resume_updated_at: string | null;
          placement_status: DbPlacementStatus;
          eligible_for_drives: boolean;
          account_status: DbAccountStatus;
          skill_progress: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id?: string | null;
          college_id: string | null;
          name: string;
          email: string;
          phone?: string;
          department: string;
          graduation_year?: number | null;
          cgpa?: number | null;
          avatar_url?: string | null;
          headline?: string;
          bio?: string;
          education?: Json;
          technical_skills?: string[];
          soft_skills?: string[];
          resume_file_name?: string;
          resume_updated_at?: string | null;
          placement_status?: DbPlacementStatus;
          eligible_for_drives?: boolean;
          account_status?: DbAccountStatus;
          skill_progress?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string | null;
          college_id?: string | null;
          name?: string;
          email?: string;
          phone?: string;
          department?: string;
          graduation_year?: number | null;
          cgpa?: number | null;
          avatar_url?: string | null;
          headline?: string;
          bio?: string;
          education?: Json;
          technical_skills?: string[];
          soft_skills?: string[];
          resume_file_name?: string;
          resume_updated_at?: string | null;
          placement_status?: DbPlacementStatus;
          eligible_for_drives?: boolean;
          account_status?: DbAccountStatus;
          skill_progress?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'students_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'students_college_id_fkey';
            columns: ['college_id'];
            isOneToOne: false;
            referencedRelation: 'colleges';
            referencedColumns: ['id'];
          }
        ];
      };
      jobs: {
        Row: {
          id: string;
          company_id: string;
          title: string;
          type: DbJobType;
          work_mode: DbWorkMode;
          location: string;
          compensation: string;
          required_skills: string[];
          eligibility_criteria: string;
          min_cgpa: number;
          deadline: string;
          posted_at: string;
          description: string;
          responsibilities: string[];
          is_active: boolean;
          approval_status: DbJobApprovalStatus;
          rejection_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          title: string;
          type: DbJobType;
          work_mode: DbWorkMode;
          location: string;
          compensation: string;
          required_skills?: string[];
          eligibility_criteria: string;
          min_cgpa?: number;
          deadline: string;
          posted_at?: string;
          description: string;
          responsibilities?: string[];
          is_active?: boolean;
          approval_status?: DbJobApprovalStatus;
          rejection_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          title?: string;
          type?: DbJobType;
          work_mode?: DbWorkMode;
          location?: string;
          compensation?: string;
          required_skills?: string[];
          eligibility_criteria?: string;
          min_cgpa?: number;
          deadline?: string;
          posted_at?: string;
          description?: string;
          responsibilities?: string[];
          is_active?: boolean;
          approval_status?: DbJobApprovalStatus;
          rejection_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'jobs_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          }
        ];
      };
      applications: {
        Row: {
          id: string;
          job_id: string;
          student_id: string;
          applied_at: string;
          status: DbApplicationStatus;
          cover_note: string;
          interview_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          job_id: string;
          student_id: string;
          applied_at?: string;
          status?: DbApplicationStatus;
          cover_note?: string;
          interview_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          job_id?: string;
          student_id?: string;
          applied_at?: string;
          status?: DbApplicationStatus;
          cover_note?: string;
          interview_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'applications_job_id_fkey';
            columns: ['job_id'];
            isOneToOne: false;
            referencedRelation: 'jobs';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'applications_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          }
        ];
      };
      assessments: {
        Row: {
          id: string;
          title: string;
          category: DbAssessmentCategory;
          difficulty: DbDifficultyLevel;
          duration_minutes: number;
          description: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          category: DbAssessmentCategory;
          difficulty: DbDifficultyLevel;
          duration_minutes: number;
          description: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          category?: DbAssessmentCategory;
          difficulty?: DbDifficultyLevel;
          duration_minutes?: number;
          description?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      assessment_questions: {
        Row: {
          id: string;
          assessment_id: string;
          question: string;
          code_snippet: string | null;
          options: string[];
          correct_index: number;
          explanation: string;
          topic: string;
          order_index: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          assessment_id: string;
          question: string;
          code_snippet?: string | null;
          options: string[];
          correct_index: number;
          explanation: string;
          topic: string;
          order_index?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          assessment_id?: string;
          question?: string;
          code_snippet?: string | null;
          options?: string[];
          correct_index?: number;
          explanation?: string;
          topic?: string;
          order_index?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'assessment_questions_assessment_id_fkey';
            columns: ['assessment_id'];
            isOneToOne: false;
            referencedRelation: 'assessments';
            referencedColumns: ['id'];
          }
        ];
      };
      assessment_attempts: {
        Row: {
          id: string;
          assessment_id: string;
          student_id: string;
          completed_at: string;
          score: number;
          total_questions: number;
          time_taken_seconds: number;
          answers: Json;
          topic_breakdown: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          assessment_id: string;
          student_id: string;
          completed_at?: string;
          score: number;
          total_questions: number;
          time_taken_seconds: number;
          answers?: Json;
          topic_breakdown?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          assessment_id?: string;
          student_id?: string;
          completed_at?: string;
          score?: number;
          total_questions?: number;
          time_taken_seconds?: number;
          answers?: Json;
          topic_breakdown?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'assessment_attempts_assessment_id_fkey';
            columns: ['assessment_id'];
            isOneToOne: false;
            referencedRelation: 'assessments';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'assessment_attempts_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          }
        ];
      };
      placement_drives: {
        Row: {
          id: string;
          college_id: string;
          title: string;
          drive_date: string;
          company_ids: string[];
          eligible_departments: string[];
          min_cgpa: number;
          status: DbDriveStatus;
          registered_student_ids: string[];
          shortlisted_count: number;
          selected_count: number;
          description: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          college_id: string;
          title: string;
          drive_date: string;
          company_ids?: string[];
          eligible_departments?: string[];
          min_cgpa?: number;
          status?: DbDriveStatus;
          registered_student_ids?: string[];
          shortlisted_count?: number;
          selected_count?: number;
          description?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          college_id?: string;
          title?: string;
          drive_date?: string;
          company_ids?: string[];
          eligible_departments?: string[];
          min_cgpa?: number;
          status?: DbDriveStatus;
          registered_student_ids?: string[];
          shortlisted_count?: number;
          selected_count?: number;
          description?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'placement_drives_college_id_fkey';
            columns: ['college_id'];
            isOneToOne: false;
            referencedRelation: 'colleges';
            referencedColumns: ['id'];
          }
        ];
      };
      notifications: {
        Row: {
          id: string;
          recipient_profile_id: string;
          recipient_role: DbUserRole;
          title: string;
          message: string;
          read: boolean;
          category: DbNotificationCategory;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          recipient_profile_id: string;
          recipient_role: DbUserRole;
          title: string;
          message: string;
          read?: boolean;
          category: DbNotificationCategory;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          recipient_profile_id?: string;
          recipient_role?: DbUserRole;
          title?: string;
          message?: string;
          read?: boolean;
          category?: DbNotificationCategory;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_recipient_profile_id_fkey';
            columns: ['recipient_profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      reports: {
        Row: {
          id: string;
          reporter_profile_id: string | null;
          target_type: DbReportTargetType;
          target_id: string | null;
          target_name: string;
          reported_by: string;
          reason: string;
          status: DbReportStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          reporter_profile_id?: string | null;
          target_type: DbReportTargetType;
          target_id?: string | null;
          target_name: string;
          reported_by: string;
          reason: string;
          status?: DbReportStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          reporter_profile_id?: string | null;
          target_type?: DbReportTargetType;
          target_id?: string | null;
          target_name?: string;
          reported_by?: string;
          reason?: string;
          status?: DbReportStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reports_reporter_profile_id_fkey';
            columns: ['reporter_profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      platform_activities: {
        Row: {
          id: string;
          actor_profile_id: string | null;
          actor: string;
          role: DbUserRole;
          action: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_profile_id?: string | null;
          actor: string;
          role: DbUserRole;
          action: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          actor_profile_id?: string | null;
          actor?: string;
          role?: DbUserRole;
          action?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'platform_activities_actor_profile_id_fkey';
            columns: ['actor_profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      current_user_role: {
        Args: Record<PropertyKey, never>;
        Returns: DbUserRole | null;
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      get_assessment_questions: {
        Args: {
          p_assessment_id: string;
        };
        Returns: {
          id: string;
          assessment_id: string;
          question: string;
          code_snippet: string | null;
          options: string[];
          topic: string;
          order_index: number;
        }[];
      };
      submit_assessment_attempt: {
        Args: {
          p_assessment_id: string;
          p_answers: Json;
          p_time_taken_seconds: number;
        };
        Returns: Database['public']['Tables']['assessment_attempts']['Row'];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
