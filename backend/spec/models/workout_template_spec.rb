require "rails_helper"

RSpec.describe WorkoutTemplate, type: :model do
  subject(:template) { build(:workout_template) }

  it { expect(template).to be_valid }

  it "requires a name" do
    template.name = ""
    expect(template).not_to be_valid
  end

  it "requires a trainer" do
    template.trainer = nil
    expect(template).not_to be_valid
  end

  it "orders exercises by position regardless of insertion order" do
    template.save!
    template.workout_exercises.create!(name: "C", sets: 1, reps: "1", position: 2)
    template.workout_exercises.create!(name: "A", sets: 1, reps: "1", position: 0)
    template.workout_exercises.create!(name: "B", sets: 1, reps: "1", position: 1)
    expect(template.reload.workout_exercises.map(&:name)).to eq(%w[A B C])
  end

  it "destroys its exercises with it" do
    template.save!
    template.workout_exercises.create!(name: "A", sets: 1, reps: "1", position: 0)
    expect { template.destroy }.to change(WorkoutExercise, :count).by(-1)
  end
end
