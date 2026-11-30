class ClientIntake < ApplicationRecord
  SEXES = %w[male female other].freeze
  TIME_FORMAT = /\A([01]\d|2[0-3]):[0-5]\d\z/
  TIME_FIELDS = %i[wake_time sleep_time breakfast_time lunch_time dinner_time].freeze

  belongs_to :coaching_relationship

  TIME_FIELDS.each { |f| validates f, format: { with: TIME_FORMAT, message: "must be HH:MM" }, allow_blank: true }
  validates :primary_goal, presence: true, length: { maximum: 255 }
  validates :age, numericality: { only_integer: true, in: 14..100 }
  validates :sex, inclusion: { in: SEXES }
  validates :height_cm, numericality: { greater_than: 50, less_than: 260 }
  validates :weight_kg, numericality: { greater_than: 20, less_than: 400 }
  validates :body_fat_percent, numericality: { greater_than: 1, less_than: 75 }, allow_nil: true
  validates :training_days_per_week, numericality: { only_integer: true, in: 1..7 }
  validates :preferred_workout_time, length: { maximum: 60 }
  validates :work_schedule, :injuries_notes, :dietary_notes, :past_history_summary, length: { maximum: 5000 }

  before_validation { TIME_FIELDS.each { |f| self[f] = self[f].presence } }
end
