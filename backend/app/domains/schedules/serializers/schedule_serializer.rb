module ScheduleSerializer
  module_function

  # Flat calendar item shared by trainer assign/list responses.
  def item(entry)
    case entry
    when ScheduledWorkout then build("workout", entry, entry.workout_template_id, entry.workout_template.name)
    when ScheduledMealPlan then build("meal_plan", entry, entry.meal_plan_template_id, entry.meal_plan_template.name)
    when PhotoSchedule then build("photo", entry, nil, nil, entry.label)
    else raise ArgumentError, "Unsupported schedule entry: #{entry.class}"
    end
  end

  def window(result)
    { from: result.from, to: result.to, time_zone: result.time_zone, items: result.entries.map { |e| item(e) } }
  end

  def agenda(result)
    {
      time_zone: result.time_zone,
      today: result.today,
      agenda: result.days.map do |day|
        {
          date: day.date,
          label: day.label,
          workout: day.workout && PlansSerializer.workout_template(day.workout),
          meal_plan: day.meal_plan && PlansSerializer.meal_plan_template(day.meal_plan),
          photo_required: day.photo_required?,
          photo_label: day.photo&.label
        }
      end
    }
  end

  def build(kind, entry, template_id, template_name, label = nil)
    { kind: kind, date: entry.scheduled_date, template_id: template_id, template_name: template_name, label: label }
  end
  private_class_method :build
end
