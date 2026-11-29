class MealPlanTemplate < ApplicationRecord
  belongs_to :trainer, class_name: "User"
  has_many :meal_slots, -> { order(:position) }, dependent: :destroy

  validates :name, presence: true
  validates :daily_calories, :protein_g, :carbs_g, :fats_g,
            numericality: { only_integer: true, greater_than_or_equal_to: 0 }, allow_nil: true
end
