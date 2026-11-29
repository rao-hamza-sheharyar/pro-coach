require "rails_helper"

RSpec.describe Plans::SaveTemplate do
  let(:trainer) { create(:user, role: :trainer) }

  describe Plans::SaveWorkoutTemplate do
    let(:exercises) do
      [{ name: "Bench", sets: 4, reps: "8", rest_seconds: 90 }, { name: "Row", sets: 3, reps: "10" }]
    end

    it "creates a template with ordered exercises" do
      result = described_class.call(template: WorkoutTemplate.new(trainer: trainer), attrs: { name: "Push" }, children: exercises)
      expect(result).to be_success
      expect(result.template).to be_persisted
      expect(result.template.workout_exercises.map { |e| [e.name, e.position] }).to eq([["Bench", 0], ["Row", 1]])
    end

    it "creates a template without touching children when children is nil" do
      result = described_class.call(template: WorkoutTemplate.new(trainer: trainer), attrs: { name: "Empty" })
      expect(result).to be_success
      expect(result.template.workout_exercises).to be_empty
    end

    context "when updating" do
      let!(:template) do
        create(:workout_template, trainer: trainer).tap { |t| t.workout_exercises.create!(name: "Old", sets: 1, reps: "1", position: 0) }
      end

      it "replaces children when given a list" do
        described_class.call(template: template, attrs: { name: "New" }, children: exercises)
        expect(template.reload.name).to eq("New")
        expect(template.workout_exercises.pluck(:name)).to eq(%w[Bench Row])
      end

      it "keeps children when children is nil" do
        described_class.call(template: template, attrs: { name: "Renamed" })
        expect(template.reload.workout_exercises.pluck(:name)).to eq(["Old"])
      end

      it "removes all children when given an empty list" do
        described_class.call(template: template, attrs: {}, children: [])
        expect(template.reload.workout_exercises).to be_empty
      end

      it "rolls back everything on an invalid nested item" do
        bad = [{ name: "Fine", sets: 3, reps: "5" }, { name: "Broken", sets: 0, reps: "5" }]
        result = described_class.call(template: template, attrs: { name: "Changed" }, children: bad)
        expect(result).not_to be_success
        expect(result.errors).to include(a_string_matching(/\AExercise 2: Sets/))
        expect(template.reload.name).not_to eq("Changed")
        expect(template.workout_exercises.pluck(:name)).to eq(["Old"])
      end
    end

    it "does not persist a new template when a nested item is invalid" do
      expect do
        result = described_class.call(template: WorkoutTemplate.new(trainer: trainer), attrs: { name: "X" },
                                      children: [{ name: "", sets: 1, reps: "1" }])
        expect(result).not_to be_success
      end.not_to change { [WorkoutTemplate.count, WorkoutExercise.count] }
    end

    it "reports parent errors without a row prefix" do
      result = described_class.call(template: WorkoutTemplate.new(trainer: trainer), attrs: { name: "" }, children: exercises)
      expect(result.errors).to eq(["Name can't be blank"])
    end
  end

  describe Plans::SaveMealPlanTemplate do
    let(:slots) do
      [{ title: "Breakfast", scheduled_time: "08:30", items_summary: "Oats" },
       { title: "Lunch", scheduled_time: "13:00", items_summary: "Chicken" }]
    end

    it "creates a template with ordered slots" do
      result = described_class.call(template: MealPlanTemplate.new(trainer: trainer),
                                    attrs: { name: "Cut", daily_calories: 2000 }, children: slots)
      expect(result).to be_success
      expect(result.template.meal_slots.map { |s| [s.title, s.position] }).to eq([["Breakfast", 0], ["Lunch", 1]])
      expect(result.template.daily_calories).to eq(2000)
    end

    context "when updating" do
      let!(:template) do
        create(:meal_plan_template, trainer: trainer).tap { |t| t.meal_slots.create!(title: "Old", items_summary: "x", position: 0) }
      end

      it "replaces slots" do
        described_class.call(template: template, attrs: { name: "Bulk" }, children: slots)
        expect(template.reload.meal_slots.pluck(:title)).to eq(%w[Breakfast Lunch])
      end

      it "rolls back everything on an invalid slot" do
        bad = [{ title: "Snack", scheduled_time: "99:99", items_summary: "x" }]
        result = described_class.call(template: template, attrs: { name: "Changed" }, children: bad)
        expect(result).not_to be_success
        expect(result.errors).to include(a_string_matching(/\AMeal slot 1: Scheduled time/))
        expect(template.reload.name).not_to eq("Changed")
        expect(template.meal_slots.pluck(:title)).to eq(["Old"])
      end
    end
  end
end
