require "rails_helper"

RSpec.describe "Schedule entry models" do
  let!(:rel) { create(:coaching_relationship) }
  let(:trainer) { rel.trainer }
  let(:client) { rel.client }
  let(:date) { Date.new(2026, 12, 1) }

  {
    ScheduledWorkout => :workout_template,
    ScheduledMealPlan => :meal_plan_template,
    PhotoSchedule => nil
  }.each do |model, template_assoc|
    describe model do
      def build_entry(model, template_assoc, trainer:, client:, template_trainer: trainer, date: Date.new(2026, 12, 1))
        attrs = { trainer: trainer, client: client, scheduled_date: date }
        attrs[template_assoc] = create(template_assoc, trainer: template_trainer) if template_assoc
        model.new(attrs)
      end

      it "is valid for a linked client" do
        expect(build_entry(model, template_assoc, trainer: trainer, client: client)).to be_valid
      end

      it "requires a date" do
        expect(build_entry(model, template_assoc, trainer: trainer, client: client, date: nil)).not_to be_valid
      end

      it "rejects a client not linked to the trainer" do
        stranger = create(:user, role: :client)
        entry = build_entry(model, template_assoc, trainer: trainer, client: stranger)
        expect(entry).not_to be_valid
        expect(entry.errors[:client]).to include("is not one of your clients")
      end

      it "allows one entry per client per date" do
        build_entry(model, template_assoc, trainer: trainer, client: client).save!
        dup = build_entry(model, template_assoc, trainer: trainer, client: client)
        expect(dup).not_to be_valid
        expect { dup.save!(validate: false) }.to raise_error(ActiveRecord::RecordNotUnique)
      end

      it "allows the same date for a different client" do
        build_entry(model, template_assoc, trainer: trainer, client: client).save!
        other = create(:coaching_relationship, trainer: trainer)
        expect(build_entry(model, template_assoc, trainer: trainer, client: other.client)).to be_valid
      end

      if template_assoc
        it "rejects another trainer's template" do
          entry = build_entry(model, template_assoc, trainer: trainer, client: client, template_trainer: create(:user, role: :trainer))
          expect(entry).not_to be_valid
          expect(entry.errors[:base]).to include("Template does not belong to this trainer")
        end
      end
    end
  end

  it "defaults the photo label" do
    expect(PhotoSchedule.new.label).to eq("Progress check-in photos")
  end
end
