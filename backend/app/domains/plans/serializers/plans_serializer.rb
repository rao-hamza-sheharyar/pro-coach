module PlansSerializer
  module_function

  def workout_plan(plan)
    {
      id: plan.id, client_id: plan.client_id, name: plan.name, notes: plan.notes, active: plan.active,
      duration_mode: plan.duration_mode, duration_value: plan.duration_value, days_per_week: plan.days_per_week, total_weeks: plan.total_weeks, updated_at: plan.updated_at,
      days: plan.days.map do |d|
        {
          id: d.id, title: d.title, position: d.position, week_number: d.week_number, day_type: d.day_type,
          cardio: d.cardio_type && { type: d.cardio_type, minutes: d.cardio_minutes, notes: d.cardio_notes },
          exercises: d.day_exercises.map do |x|
            { id: x.id, position: x.position, sets: x.sets, reps: x.reps, rest_seconds: x.rest_seconds, notes: x.notes,
              exercise: exercise(x.exercise) }
          end
        }
      end
    }
  end

  def exercise(e)
    { id: e.id, external_id: e.external_id, name: e.name, body_part: e.body_part, sub_part: e.sub_part,
      target_muscle: e.target_muscle, equipment: e.equipment, secondary_muscles: e.secondary_muscles,
      instructions: e.instructions, gif_url: e.gif_url, is_custom: e.is_custom }
  end

  def workout_template(t)
    {
      id: t.id, name: t.name, notes: t.notes, created_at: t.created_at, updated_at: t.updated_at,
      exercises: t.workout_exercises.map do |e|
        { id: e.id, name: e.name, sets: e.sets, reps: e.reps, rest_seconds: e.rest_seconds,
          target_notes: e.target_notes, position: e.position }
      end
    }
  end

  def meal_plan_template(t)
    {
      id: t.id, name: t.name, daily_calories: t.daily_calories, protein_g: t.protein_g,
      carbs_g: t.carbs_g, fats_g: t.fats_g, notes: t.notes,
      created_at: t.created_at, updated_at: t.updated_at,
      meal_slots: t.meal_slots.map do |s|
        { id: s.id, title: s.title, scheduled_time: s.scheduled_time,
          items_summary: s.items_summary, position: s.position }
      end
    }
  end
end
