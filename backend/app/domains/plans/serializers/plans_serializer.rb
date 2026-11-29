module PlansSerializer
  module_function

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
