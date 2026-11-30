class CoachingPayment < ApplicationRecord
  STATUSES = %w[paid partial pending].freeze

  belongs_to :coaching_relationship
  has_one :invoice, class_name: "CoachingInvoice", dependent: :destroy

  before_validation :default_currency, :default_renewal_date

  validates :status, inclusion: { in: STATUSES }
  validates :total_amount, numericality: { greater_than_or_equal_to: 0 }
  validates :amount_paid, numericality: { greater_than_or_equal_to: 0 }
  validates :cycle_weeks, numericality: { only_integer: true, greater_than: 0, less_than_or_equal_to: 104 }
  validates :cycle_start_date, :renewal_date, presence: true
  validates :currency, format: { with: /\A[A-Z]{3}\z/ }
  validates :paid_on, presence: true, unless: -> { status == "pending" }
  validate :paid_within_total
  validate :renewal_not_before_start

  def pending? = status == "pending"

  private

  def default_currency
    self.currency = currency.presence&.upcase || "GBP"
  end

  def default_renewal_date
    return if renewal_date.present? || cycle_start_date.blank? || cycle_weeks.blank?

    self.renewal_date = cycle_start_date + cycle_weeks.to_i.weeks
  end

  def paid_within_total
    return if total_amount.blank? || amount_paid.blank?

    errors.add(:amount_paid, "cannot exceed the total amount") if amount_paid > total_amount
  end

  def renewal_not_before_start
    return if renewal_date.blank? || cycle_start_date.blank?

    errors.add(:renewal_date, "cannot be before the cycle start date") if renewal_date < cycle_start_date
  end
end
