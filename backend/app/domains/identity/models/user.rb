class User < ApplicationRecord
  has_secure_password

  enum :role, { trainer: 0, client: 1 }

  before_validation { self.email = email.to_s.strip.downcase }

  validates :full_name, presence: true
  validates :email, presence: true, uniqueness: true,
                    format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :role, presence: true
  validates :password, length: { minimum: 8 }, allow_nil: true
  validate :time_zone_must_be_valid

  def as_json_public
    { id: id, full_name: full_name, email: email, role: role, time_zone: time_zone }
  end

  private

  def time_zone_must_be_valid
    return if time_zone.present? && ActiveSupport::TimeZone[time_zone]

    errors.add(:time_zone, "is not a valid time zone")
  end
end
