class CoachingRelationship < ApplicationRecord
  belongs_to :trainer, class_name: "User"
  belongs_to :client, class_name: "User"

  enum :status, { active: 0, paused: 1, archived: 2 }, validate: true

  validates :client_id, uniqueness: true
  validates :starting_weight_kg, numericality: { greater_than: 0, less_than: 1000 }, allow_nil: true
  validate :roles_must_match

  private

  def roles_must_match
    errors.add(:trainer, "must have the trainer role") if trainer && !trainer.trainer?
    errors.add(:client, "must have the client role") if client && !client.client?
  end
end
