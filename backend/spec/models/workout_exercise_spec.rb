require "rails_helper"

RSpec.describe WorkoutExercise, type: :model do
  subject(:exercise) do
    build(:workout_template).workout_exercises.build(name: "Squat", sets: 3, reps: "5", rest_seconds: 120, position: 0)
  end

  it { expect(exercise).to be_valid }

  %i[name reps position].each do |attr|
    it "requires #{attr}" do
      exercise[attr] = nil
      expect(exercise).not_to be_valid
      expect(exercise.errors[attr]).to be_present
    end
  end

  it "requires sets" do
    exercise.sets = nil
    expect(exercise).not_to be_valid
  end

  it "requires sets to be a positive integer" do
    [0, -1, 2.5].each do |bad|
      exercise.sets = bad
      expect(exercise).not_to be_valid, "expected sets=#{bad} to be invalid"
    end
  end

  it "allows reps as a range string" do
    exercise.reps = "8-10"
    expect(exercise).to be_valid
  end

  it "treats rest_seconds as optional but non-negative" do
    exercise.rest_seconds = nil
    expect(exercise).to be_valid
    exercise.rest_seconds = -5
    expect(exercise).not_to be_valid
  end

  it "requires a workout template" do
    exercise.workout_template = nil
    expect(exercise).not_to be_valid
  end
end
