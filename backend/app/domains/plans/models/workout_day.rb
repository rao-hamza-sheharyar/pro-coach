class WorkoutDay < ApplicationRecord
  DAY_TYPES = %w[workout rest].freeze
  CARDIO_TYPES = %w[treadmill].freeze

  belongs_to :workout_plan
  has_many :day_exercises, -> { order(:position) }, class_name: "WorkoutDayExercise", dependent: :destroy

  validates :title, presence: true, length: { maximum: 80 }
  validates :position, presence: true
  validates :week_number, numericality: { only_integer: true, greater_than_or_equal_to: 1 }
  validates :day_type, inclusion: { in: DAY_TYPES }
  validates :cardio_type, inclusion: { in: CARDIO_TYPES }, allow_nil: true
  validates :cardio_minutes, presence: true, numericality: { only_integer: true, greater_than: 0, less_than_or_equal_to: 300 }, if: :cardio_type
  validates :cardio_minutes, absence: true, unless: :cardio_type
  validates :cardio_notes, length: { maximum: 500 }

  def rest? = day_type == "rest"
end
