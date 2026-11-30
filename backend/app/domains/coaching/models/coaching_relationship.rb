class CoachingRelationship < ApplicationRecord
  TRACKS = %w[general_fitness contest_prep].freeze
  PREP_CATEGORIES = %w[natural enhanced].freeze

  belongs_to :trainer, class_name: "User"
  belongs_to :client, class_name: "User"
  has_many :payments, class_name: "CoachingPayment", dependent: :destroy
  has_one :intake, class_name: "ClientIntake", dependent: :destroy

  has_secure_token :intake_token, length: 24

  enum :status, { active: 0, paused: 1, archived: 2 }, validate: true

  before_validation :normalize_track

  validates :client_id, uniqueness: true
  validates :starting_weight_kg, numericality: { greater_than: 0, less_than: 1000 }, allow_nil: true
  validates :client_track, inclusion: { in: TRACKS }
  validates :prep_category, inclusion: { in: PREP_CATEGORIES }, if: :contest_prep?
  validates :contest_name, length: { maximum: 120 }
  validate :roles_must_match

  scope :contest_prep_first, lambda {
    order(Arel.sql("CASE WHEN client_track = 'contest_prep' THEN 0 ELSE 1 END"),
          Arel.sql("CASE WHEN client_track = 'contest_prep' AND show_date IS NULL THEN 1 ELSE 0 END"),
          :show_date, :created_at)
  }

  def contest_prep? = client_track == "contest_prep"

  # Most recent billing cycle; earlier payments are kept as history.
  def current_payment
    payments.max_by { |p| [p.cycle_start_date, p.id] }
  end

  private

  # General-fitness clients carry no contest details; blank strings become nil.
  def normalize_track
    self.contest_name = contest_name.presence
    self.prep_category = prep_category.presence
    return if contest_prep?

    self.prep_category = nil
    self.contest_name = nil
    self.show_date = nil
  end

  def roles_must_match
    errors.add(:trainer, "must have the trainer role") if trainer && !trainer.trainer?
    errors.add(:client, "must have the client role") if client && !client.client?
  end
end
