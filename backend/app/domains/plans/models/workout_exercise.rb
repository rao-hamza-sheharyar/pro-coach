class WorkoutExercise < ApplicationRecord
  belongs_to :workout_template

  validates :name, :reps, :position, presence: true
  validates :sets, numericality: { only_integer: true, greater_than: 0 }
  validates :rest_seconds, numericality: { only_integer: true, greater_than_or_equal_to: 0 }, allow_nil: true
end
