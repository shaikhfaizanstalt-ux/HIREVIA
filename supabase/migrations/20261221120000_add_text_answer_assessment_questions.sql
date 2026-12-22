-- Support both multiple-choice and text-answer assessment questions.
-- Existing questions remain multiple-choice and retain their current options/answers.

alter table public.assessment_questions
  add column if not exists question_type text not null default 'multiple_choice',
  add column if not exists sample_answer text;

alter table public.assessment_questions
  alter column options drop not null,
  alter column correct_index drop not null;

alter table public.assessment_questions
  add constraint assessment_questions_question_type_check
    check (question_type in ('multiple_choice', 'text_answer')),
  add constraint assessment_questions_answer_shape_check
    check (
      (
        question_type = 'multiple_choice'
        and options is not null
        and cardinality(options) >= 2
        and correct_index is not null
        and correct_index >= 0
        and correct_index < cardinality(options)
      )
      or
      (
        question_type = 'text_answer'
        and options is null
        and correct_index is null
      )
    );
