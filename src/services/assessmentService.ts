import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

export async function submitStudentAssessment(
  assessmentId: string,
  answers: Record<string, number>,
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

export async function publishAssessment(input: {
  title: string;
  category: string;
  difficulty: string;
  duration_minutes: number;
  description: string;
  is_active: boolean;
  questions: Array<{
    question: string;
    code_snippet: string | null;
    options: string[];
    correct_index: number;
    explanation: string;
    topic: string;
    order_index: number;
  }>;
}) {
  const { data: assessment, error } = await supabase.from('assessments').insert({
    title: input.title,
    category: input.category,
    difficulty: input.difficulty,
    duration_minutes: input.duration_minutes,
    description: input.description,
    is_active: input.is_active,
  } as Database['public']['Tables']['assessments']['Insert']).select('*').single();
  if (error) throw error;
  const { data: questions, error: questionError } = await supabase.from('assessment_questions')
    .insert(input.questions.map((question) => ({ ...question, assessment_id: assessment.id })))
    .select('*');
  if (questionError || !questions) {
    await supabase.from('assessments').delete().eq('id', assessment.id);
    throw questionError || new Error('Assessment questions could not be saved; the incomplete assessment was rolled back.');
  }
  return { assessment, questions };
}
