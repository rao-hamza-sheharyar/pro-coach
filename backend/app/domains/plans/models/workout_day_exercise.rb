class WorkoutDayExercise < ApplicationRecord
  belongs_to :workout_day
  belongs_to :exercise

  validates :position, presence: true
  validates :sets, numericality: { only_integer: true, greater_than: 0, less_than_or_equal_to: 50 }
  validates :reps, presence: true, length: { maximum: 20 }
  validates :rest_seconds, numericality: { only_integer: true, greater_than_or_equal_to: 0, less_than_or_equal_to: 3600 }, allow_nil: true
  validates :notes, length: { maximum: 500 }
end
