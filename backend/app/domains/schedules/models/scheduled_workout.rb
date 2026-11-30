class ScheduledWorkout < ApplicationRecord
  include ScheduleEntry

  belongs_to :workout_template

  validate { template_must_belong_to_trainer(workout_template) }
end
