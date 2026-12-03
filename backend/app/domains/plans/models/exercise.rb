class Exercise < ApplicationRecord
  validates :external_id, :name, :body_part, presence: true
  validates :external_id, uniqueness: true

  scope :search, lambda { |q|
    q.present? ? where("exercises.name ILIKE ?", "%#{sanitize_sql_like(q.to_s.strip)}%") : all
  }
  scope :for_body_part, ->(v) { v.present? ? where(body_part: v) : all }
  scope :for_sub_part, ->(v) { v.present? ? where(sub_part: v) : all }
  scope :for_equipment, ->(v) { v.present? ? where(equipment: v) : all }
end
