class CoachingInvoice < ApplicationRecord
  belongs_to :coaching_payment

  has_secure_token :share_token, length: 24

  before_validation :assign_defaults, on: :create

  validates :invoice_number, presence: true, uniqueness: true, format: { with: /\AINV-\d{4}-\d{4,}\z/ }
  validates :issued_on, presence: true

  delegate :coaching_relationship, to: :coaching_payment
  delegate :client, :trainer, to: :coaching_relationship

  # INV-<year>-<sequence>, sequence restarts each year and is zero-padded to four digits.
  def self.next_number(year)
    prefix = "INV-#{year}-"
    last = where("invoice_number LIKE ?", "#{prefix}%").maximum(Arel.sql("CAST(SUBSTRING(invoice_number FROM '[0-9]+$') AS INTEGER)"))
    "#{prefix}#{((last || 0) + 1).to_s.rjust(4, '0')}"
  end

  def sent? = sent_at.present?

  private

  def assign_defaults
    self.issued_on ||= Date.current
    self.invoice_number ||= self.class.next_number(issued_on.year)
  end
end
