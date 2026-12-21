import { firebaseSupabase as supabase } from '../lib/supabase';
import type { Database } from '../types/database';

export async function submitStudentAssessment(
  assessmentId: string,
  answers: Record<string, number | string>,
  timeTakenSeconds: number
) {
  const { data, error } = await (supabase as any).rpc('submit_assessment_attempt', {
    p_assessment_id: assessmentId,
    p_answers: answers,
    p_time_taken_seconds: timeTakenSeconds,
  });
  if (error) throw error;
  if (!data) throw new Error('No assessment attempt record was returned.');
  return data as Database['public']['Tables']['assessment_attempts']['Row'];
}

export async function setAssessmentVisibility(assessmentId: string, isActive: boolean) {
  const { data, error } = await supabase.from('assessments')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', assessmentId).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('The assessment was not found or could not be updated.');
}

type PublishAssessmentInput = {
  title: string;
  category: string;
  difficulty: string;
  duration_minutes: number;
  description: string;
  is_active: boolean;
  company_id?: string | null;
  questions: Array<{
    question: string;
    code_snippet: string | null;
    options: string[] | null;
    correct_index: number | null;
    question_type: 'multiple_choice' | 'text_answer';
    sample_answer: string | null;
    explanation: string;
    topic: string;
    order_index: number;
  }>;
};

type PublishedAssessment = {
  assessment: Database['public']['Tables']['assessments']['Row'];
  questions: Database['public']['Tables']['assessment_questions']['Row'][];
};

/** Assessment and questions are inserted by one PostgreSQL transaction. */
export async function publishAssessment(input: PublishAssessmentInput): Promise<PublishedAssessment> {
  const { data, error } = await (supabase as any).rpc('publish_assessment_with_questions', {
    p_assessment: {
      title: input.title,
      category: input.category,
      difficulty: input.difficulty,
      duration_minutes: input.duration_minutes,
      description: input.description,
      is_active: input.is_active,
    },
    p_questions: input.questions,
    p_company_id: input.company_id ?? null,
  });
  if (error) throw error;
  if (!data?.assessment || !Array.isArray(data.questions)) {
    throw new Error('The database did not return the published assessment and its questions.');
  }
  return data as PublishedAssessment;
}
