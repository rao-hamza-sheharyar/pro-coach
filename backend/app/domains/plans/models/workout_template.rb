class WorkoutTemplate < ApplicationRecord
  belongs_to :trainer, class_name: "User"
  has_many :workout_exercises, -> { order(:position) }, dependent: :destroy

  validates :name, presence: true
end
