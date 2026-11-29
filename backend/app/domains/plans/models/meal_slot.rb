class MealSlot < ApplicationRecord
  TIME_FORMAT = /\A([01]\d|2[0-3]):[0-5]\d\z/

  belongs_to :meal_plan_template

  validates :title, :items_summary, :position, presence: true
  validates :scheduled_time, format: { with: TIME_FORMAT, message: "must be in HH:MM format" }, allow_blank: true
end
