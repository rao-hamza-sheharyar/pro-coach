# Shared behaviour for anything a trainer schedules on a client's calendar.
module ScheduleEntry
  extend ActiveSupport::Concern

  included do
    belongs_to :trainer, class_name: "User"
    belongs_to :client, class_name: "User"

    validates :scheduled_date, presence: true
    validates :client_id, uniqueness: { scope: :scheduled_date }
    validate :client_must_belong_to_trainer
  end

  private

  def client_must_belong_to_trainer
    return if trainer_id.blank? || client_id.blank?
    return if CoachingRelationship.exists?(trainer_id: trainer_id, client_id: client_id)

    errors.add(:client, "is not one of your clients")
  end

  def template_must_belong_to_trainer(template)
    return if template.nil? || template.trainer_id == trainer_id

    errors.add(:base, "Template does not belong to this trainer")
  end
end
