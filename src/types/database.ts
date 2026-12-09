export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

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
export type DbCompanyMembershipRole = 'owner' | 'recruiter';

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      applications: {
        Row: {
          applied_at: string
          cover_note: string
          created_at: string
          id: string
          interview_date: string | null
          job_id: string
          status: DbApplicationStatus
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string
          cover_note?: string
          created_at?: string
          id?: string
          interview_date?: string | null
          job_id: string
          status?: DbApplicationStatus
          student_id: string
          updated_at?: string
        }
        Update: {
          applied_at?: string
          cover_note?: string
          created_at?: string
          id?: string
          interview_date?: string | null
          job_id?: string
          status?: DbApplicationStatus
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_attempts: {
        Row: {
          answers: NonNullable<Json>
          assessment_id: string
          completed_at: string
          created_at: string
          id: string
          score: number
          student_id: string
          time_taken_seconds: number
          topic_breakdown: NonNullable<Json>
          total_questions: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          assessment_id: string
          completed_at?: string
          created_at?: string
          id?: string
          score: number
          student_id: string
          time_taken_seconds: number
          topic_breakdown?: NonNullable<Json>
          total_questions: number
          updated_at?: string
        }
        Update: {
          answers?: NonNullable<Json>
          assessment_id?: string
          completed_at?: string
          created_at?: string
          id?: string
          score?: number
          student_id?: string
          time_taken_seconds?: number
          topic_breakdown?: NonNullable<Json>
          total_questions?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_attempts_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessment_attempts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_questions: {
        Row: {
          assessment_id: string
          code_snippet: string | null
          correct_index: number
          created_at: string
          explanation: string
          id: string
          options: string[]
          order_index: number
          question: string
          topic: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assessment_id: string
          code_snippet?: string | null
          correct_index: number
          created_at?: string
          explanation: string
          id?: string
          options: string[]
          order_index?: number
          question: string
          topic: string
          updated_at?: string
        }
        Update: {
          assessment_id?: string
          code_snippet?: string | null
          correct_index?: number
          created_at?: string
          explanation?: string
          id?: string
          options?: string[]
          order_index?: number
          question?: string
          topic?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_questions_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
        ]
      }
      assessments: {
        Row: {
          category: DbAssessmentCategory
          created_at: string
          description: string
          difficulty: DbDifficultyLevel
          duration_minutes: number
          id: string
          is_active: boolean
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: DbAssessmentCategory
          created_at?: string
          description: string
          difficulty: DbDifficultyLevel
          duration_minutes: number
          id?: string
          is_active?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          category?: DbAssessmentCategory
          created_at?: string
          description?: string
          difficulty?: DbDifficultyLevel
          duration_minutes?: number
          id?: string
          is_active?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      colleges: {
        Row: {
          account_status: DbAccountStatus
          coordinator_email: string | null
          coordinator_name: string | null
          created_at: string
          departments: string[]
          established_year: number | null
          id: string
          location: string
          name: string
          profile_id: string | null
          short_name: string
          updated_at: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          account_status?: DbAccountStatus
          coordinator_email?: string | null
          coordinator_name?: string | null
          created_at?: string
          departments?: string[]
          established_year?: number | null
          id?: string
          location: string
          name: string
          profile_id?: string | null
          short_name: string
          updated_at?: string
          verified?: boolean
        }
        Update: {
          account_status?: DbAccountStatus
          coordinator_email?: string | null
          coordinator_name?: string | null
          created_at?: string
          departments?: string[]
          established_year?: number | null
          id?: string
          location?: string
          name?: string
          profile_id?: string | null
          short_name?: string
          updated_at?: string
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "colleges_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          account_status: DbAccountStatus
          created_at: string
          description: string
          id: string
          industry: string
          initials: string
          location: string
          name: string
          profile_id: string | null
          recruiter_email: string
          recruiter_name: string
          size: string
          updated_at: string
          verified: boolean
          website: string
        }
        ComputedFields: never
        Insert: {
          account_status?: DbAccountStatus
          created_at?: string
          description?: string
          id?: string
          industry: string
          initials: string
          location: string
          name: string
          profile_id?: string | null
          recruiter_email: string
          recruiter_name: string
          size: string
          updated_at?: string
          verified?: boolean
          website: string
        }
        Update: {
          account_status?: DbAccountStatus
          created_at?: string
          description?: string
          id?: string
          industry?: string
          initials?: string
          location?: string
          name?: string
          profile_id?: string | null
          recruiter_email?: string
          recruiter_name?: string
          size?: string
          updated_at?: string
          verified?: boolean
          website?: string
        }
        Relationships: [
          {
            foreignKeyName: "companies_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      company_memberships: {
        Row: {
          company_id: string
          created_at: string
          id: string
          membership_role: DbCompanyMembershipRole
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          membership_role?: DbCompanyMembershipRole
          profile_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          membership_role?: DbCompanyMembershipRole
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_memberships_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_memberships_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_questions: {
        Row: {
          answer: string
          category: string
          created_at: string
          difficulty: string
          explanation: string | null
          id: string
          is_active: boolean
          question: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          category: string
          created_at?: string
          difficulty: string
          explanation?: string | null
          id: string
          is_active?: boolean
          question: string
          title: string
          updated_at?: string
        }
        Update: {
          answer?: string
          category?: string
          created_at?: string
          difficulty?: string
          explanation?: string | null
          id?: string
          is_active?: boolean
          question?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      jobs: {
        Row: {
          approval_status: DbJobApprovalStatus
          company_id: string
          compensation: string
          created_at: string
          deadline: string
          description: string
          eligibility_criteria: string
          id: string
          is_active: boolean
          location: string
          min_cgpa: number
          posted_at: string
          rejection_reason: string | null
          required_skills: string[]
          responsibilities: string[]
          title: string
          type: DbJobType
          updated_at: string
          work_mode: DbWorkMode
        }
        ComputedFields: never
        Insert: {
          approval_status?: DbJobApprovalStatus
          company_id: string
          compensation: string
          created_at?: string
          deadline: string
          description: string
          eligibility_criteria: string
          id?: string
          is_active?: boolean
          location: string
          min_cgpa?: number
          posted_at?: string
          rejection_reason?: string | null
          required_skills?: string[]
          responsibilities?: string[]
          title: string
          type: DbJobType
          updated_at?: string
          work_mode: DbWorkMode
        }
        Update: {
          approval_status?: DbJobApprovalStatus
          company_id?: string
          compensation?: string
          created_at?: string
          deadline?: string
          description?: string
          eligibility_criteria?: string
          id?: string
          is_active?: boolean
          location?: string
          min_cgpa?: number
          posted_at?: string
          rejection_reason?: string | null
          required_skills?: string[]
          responsibilities?: string[]
          title?: string
          type?: DbJobType
          updated_at?: string
          work_mode?: DbWorkMode
        }
        Relationships: [
          {
            foreignKeyName: "jobs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          category: DbNotificationCategory
          created_at: string
          id: string
          message: string
          read: boolean
          recipient_profile_id: string
          recipient_role: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: DbNotificationCategory
          created_at?: string
          id?: string
          message: string
          read?: boolean
          recipient_profile_id: string
          recipient_role: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: DbNotificationCategory
          created_at?: string
          id?: string
          message?: string
          read?: boolean
          recipient_profile_id?: string
          recipient_role?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_recipient_profile_id_fkey"
            columns: ["recipient_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      placement_drives: {
        Row: {
          college_id: string
          company_ids: string[]
          created_at: string
          description: string
          drive_date: string
          eligible_departments: string[]
          id: string
          min_cgpa: number
          registered_student_ids: string[]
          selected_count: number
          shortlisted_count: number
          status: DbDriveStatus
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          college_id: string
          company_ids?: string[]
          created_at?: string
          description?: string
          drive_date: string
          eligible_departments?: string[]
          id?: string
          min_cgpa?: number
          registered_student_ids?: string[]
          selected_count?: number
          shortlisted_count?: number
          status?: DbDriveStatus
          title: string
          updated_at?: string
        }
        Update: {
          college_id?: string
          company_ids?: string[]
          created_at?: string
          description?: string
          drive_date?: string
          eligible_departments?: string[]
          id?: string
          min_cgpa?: number
          registered_student_ids?: string[]
          selected_count?: number
          shortlisted_count?: number
          status?: DbDriveStatus
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "placement_drives_college_id_fkey"
            columns: ["college_id"]
            isOneToOne: false
            referencedRelation: "colleges"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_activities: {
        Row: {
          action: string
          actor: string
          actor_profile_id: string | null
          created_at: string
          id: string
          role: DbUserRole
        }
        ComputedFields: never
        Insert: {
          action: string
          actor: string
          actor_profile_id?: string | null
          created_at?: string
          id?: string
          role: DbUserRole
        }
        Update: {
          action?: string
          actor?: string
          actor_profile_id?: string | null
          created_at?: string
          id?: string
          role?: DbUserRole
        }
        Relationships: [
          {
            foreignKeyName: "platform_activities_actor_profile_id_fkey"
            columns: ["actor_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: DbAccountStatus
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          role: DbUserRole
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_status?: DbAccountStatus
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name: string
          id: string
          role?: DbUserRole
          updated_at?: string
        }
        Update: {
          account_status?: DbAccountStatus
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          role?: DbUserRole
          updated_at?: string
        }
        Relationships: []
      }
      project_admin_assignments: {
        Row: {
          assigned_at: string
          previous_role: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          previous_role: string
          profile_id: string
        }
        Update: {
          assigned_at?: string
          previous_role?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_admin_assignments_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      project_governance: {
        Row: {
          owner_profile_id: string
          singleton: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          owner_profile_id: string
          singleton?: boolean
          updated_at?: string
        }
        Update: {
          owner_profile_id?: string
          singleton?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_governance_owner_profile_id_fkey"
            columns: ["owner_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          created_at: string
          id: string
          reason: string
          reported_by: string
          reporter_profile_id: string | null
          status: DbReportStatus
          target_id: string | null
          target_name: string
          target_type: DbReportTargetType
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason: string
          reported_by?: string
          reporter_profile_id?: string | null
          status?: DbReportStatus
          target_id?: string | null
          target_name: string
          target_type: DbReportTargetType
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          reported_by?: string
          reporter_profile_id?: string | null
          status?: DbReportStatus
          target_id?: string | null
          target_name?: string
          target_type?: DbReportTargetType
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_reporter_profile_id_fkey"
            columns: ["reporter_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_interview_bookmarks: {
        Row: {
          created_at: string
          id: string
          question_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          question_id: string
          student_id: string
        }
        Update: {
          created_at?: string
          id?: string
          question_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_interview_bookmarks_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "interview_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_interview_bookmarks_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_interview_progress: {
        Row: {
          id: string
          question_id: string
          reviewed_at: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          question_id: string
          reviewed_at?: string
          student_id: string
        }
        Update: {
          id?: string
          question_id?: string
          reviewed_at?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_interview_progress_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "interview_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_interview_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          account_status: DbAccountStatus
          avatar_url: string | null
          bio: string
          cgpa: number | null
          college_id: string | null
          created_at: string
          department: string
          education: NonNullable<Json>
          eligible_for_drives: boolean
          email: string
          graduation_year: number | null
          headline: string
          id: string
          name: string
          phone: string
          placement_status: DbPlacementStatus
          profile_id: string | null
          resume_file_name: string
          resume_updated_at: string | null
          skill_progress: NonNullable<Json>
          soft_skills: string[]
          technical_skills: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_status?: DbAccountStatus
          avatar_url?: string | null
          bio?: string
          cgpa?: number | null
          college_id?: string | null
          created_at?: string
          department: string
          education?: NonNullable<Json>
          eligible_for_drives?: boolean
          email: string
          graduation_year?: number | null
          headline?: string
          id?: string
          name: string
          phone?: string
          placement_status?: DbPlacementStatus
          profile_id?: string | null
          resume_file_name?: string
          resume_updated_at?: string | null
          skill_progress?: NonNullable<Json>
          soft_skills?: string[]
          technical_skills?: string[]
          updated_at?: string
        }
        Update: {
          account_status?: DbAccountStatus
          avatar_url?: string | null
          bio?: string
          cgpa?: number | null
          college_id?: string | null
          created_at?: string
          department?: string
          education?: NonNullable<Json>
          eligible_for_drives?: boolean
          email?: string
          graduation_year?: number | null
          headline?: string
          id?: string
          name?: string
          phone?: string
          placement_status?: DbPlacementStatus
          profile_id?: string | null
          resume_file_name?: string
          resume_updated_at?: string | null
          skill_progress?: NonNullable<Json>
          soft_skills?: string[]
          technical_skills?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_college_id_fkey"
            columns: ["college_id"]
            isOneToOne: false
            referencedRelation: "colleges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_set_account_status: {
        Args: { p_entity: string; p_record_id: string; p_status: string }
        Returns: Json
      }
      current_user_role: { Args: Record<PropertyKey, never>; Returns: string }
      get_assessment_attempt_review: {
        Args: { p_assessment_id: string }
        Returns: {
          code_snippet: string
          correct_index: number
          explanation: string
          id: string
          options: string[]
          order_index: number
          question: string
          topic: string
        }[]
      }
      get_assessment_questions: {
        Args: { p_assessment_id: string }
        Returns: {
          assessment_id: string
          code_snippet: string
          id: string
          options: string[]
          order_index: number
          question: string
          topic: string
        }[]
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_college_owner: { Args: { p_college_id: string }; Returns: boolean }
      is_company_member: { Args: { p_company_id: string }; Returns: boolean }
      is_company_owner: { Args: { p_company_id: string }; Returns: boolean }
      is_job_owner: { Args: { p_job_id: string }; Returns: boolean }
      is_project_owner: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_student_college_owner: {
        Args: { p_student_id: string }
        Returns: boolean
      }
      is_student_owner: { Args: { p_student_id: string }; Returns: boolean }
      owner_list_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          account_status: string
          created_at: string
          email: string
          full_name: string
          id: string
          role: string
        }[]
      }
      owner_set_platform_admin: {
        Args: { make_admin: boolean; target_profile_id: string }
        Returns: undefined
      }
      publish_assessment_with_questions: {
        Args: { p_assessment: Json; p_questions: Json }
        Returns: Json
      }
      recruiter_has_application_from_student: {
        Args: { p_student_id: string }
        Returns: boolean
      }
      submit_assessment_attempt: {
        Args: {
          p_answers: Json
          p_assessment_id: string
          p_time_taken_seconds: number
        }
        Returns: {
          answers: NonNullable<Json>
          assessment_id: string
          completed_at: string
          created_at: string
          id: string
          score: number
          student_id: string
          time_taken_seconds: number
          topic_breakdown: NonNullable<Json>
          total_questions: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "assessment_attempts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
