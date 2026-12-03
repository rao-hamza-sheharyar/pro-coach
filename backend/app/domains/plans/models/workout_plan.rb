class WorkoutPlan < ApplicationRecord
  MODES = %w[days weeks months].freeze
  # Maximum duration_value per mode; going past a limit moves the coach to the next mode.
  LIMITS = { "days" => 7, "weeks" => 3, "months" => 6 }.freeze
  WEEKS_PER_MONTH = 4

  belongs_to :client, class_name: "User"
  has_many :days, -> { order(:position) }, class_name: "WorkoutDay", dependent: :destroy

  validates :name, presence: true, length: { maximum: 120 }
  validates :notes, length: { maximum: 2000 }
  validates :duration_mode, inclusion: { in: MODES }
  validates :days_per_week, numericality: { only_integer: true, greater_than_or_equal_to: 1, less_than_or_equal_to: 7 }
  validate :duration_within_limit

  def total_weeks
    case duration_mode
    when "weeks" then duration_value
    when "months" then duration_value * WEEKS_PER_MONTH
    else 1
    end
  end

  private

  def duration_within_limit
    limit = LIMITS[duration_mode]
    return if limit.nil? || (duration_value.is_a?(Integer) && duration_value.between?(1, limit))

    errors.add(:duration_value, "must be between 1 and #{limit} #{duration_mode}")
  end
end
