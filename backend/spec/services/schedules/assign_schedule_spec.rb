require "rails_helper"

RSpec.describe Schedules::AssignSchedule do
  let!(:trainer) { create(:user, role: :trainer) }
  let!(:rel) { create(:coaching_relationship, trainer: trainer) }
  let(:client) { rel.client }
  let(:workout) { create(:workout_template, trainer: trainer) }
  let(:other_workout) { create(:workout_template, trainer: trainer, name: "Pull Day") }
  let(:meal_plan) { create(:meal_plan_template, trainer: trainer) }
  let(:errors) { Schedules::Errors }

  def assign(kind, **opts) = described_class.assign(trainer: trainer, client_id: client.id, kind: kind, **opts)
  def unassign(kind, date) = described_class.unassign(trainer: trainer, client_id: client.id, kind: kind, date: date)

  # 2026-11-30 is a Monday
  let(:monday) { "2026-11-30" }

  describe ".assign" do
    context "single date" do
      it "assigns a workout" do
        entries = assign("workout", template_id: workout.id, start_date: monday)
        expect(entries.size).to eq(1)
        expect(entries.first).to have_attributes(client_id: client.id, trainer_id: trainer.id,
                                                 workout_template_id: workout.id, scheduled_date: Date.new(2026, 11, 30))
      end

      it "assigns a meal plan" do
        assign("meal_plan", template_id: meal_plan.id, start_date: monday)
        expect(ScheduledMealPlan.find_by(client: client, scheduled_date: monday).meal_plan_template).to eq(meal_plan)
      end

      it "assigns a photo day with the default label" do
        assign("photo", start_date: monday)
        expect(PhotoSchedule.find_by(client: client, scheduled_date: monday).label).to eq("Progress check-in photos")
      end

      it "assigns a photo day with a custom label" do
        assign("photo", start_date: monday, label: "Front & side")
        expect(PhotoSchedule.last.label).to eq("Front & side")
      end

      it "keeps an existing photo label when re-assigned without one" do
        assign("photo", start_date: monday, label: "Front & side")
        assign("photo", start_date: monday)
        expect(PhotoSchedule.count).to eq(1)
        expect(PhotoSchedule.last.label).to eq("Front & side")
      end

      it "accepts Date objects" do
        expect(assign("photo", start_date: Date.new(2026, 11, 30)).first.scheduled_date).to eq(Date.new(2026, 11, 30))
      end
    end

    context "upsert / replace" do
      it "replaces the template on the same date instead of duplicating" do
        assign("workout", template_id: workout.id, start_date: monday)
        expect { assign("workout", template_id: other_workout.id, start_date: monday) }
          .not_to change(ScheduledWorkout, :count)
        expect(ScheduledWorkout.last.workout_template).to eq(other_workout)
      end

      it "is idempotent" do
        2.times { assign("workout", template_id: workout.id, start_date: monday) }
        expect(ScheduledWorkout.count).to eq(1)
      end

      it "does not touch other clients" do
        other = create(:coaching_relationship, trainer: trainer)
        assign("workout", template_id: workout.id, start_date: monday)
        described_class.assign(trainer: trainer, client_id: other.client_id, kind: "workout",
                               template_id: other_workout.id, start_date: monday)
        expect(ScheduledWorkout.where(scheduled_date: monday).pluck(:client_id, :workout_template_id))
          .to contain_exactly([client.id, workout.id], [other.client_id, other_workout.id])
      end

      it "lets different kinds share a date" do
        assign("workout", template_id: workout.id, start_date: monday)
        assign("meal_plan", template_id: meal_plan.id, start_date: monday)
        assign("photo", start_date: monday)
        expect([ScheduledWorkout, ScheduledMealPlan, PhotoSchedule].map(&:count)).to eq([1, 1, 1])
      end
    end

    context "date ranges" do
      it "fills every date in the range" do
        entries = assign("workout", template_id: workout.id, start_date: monday, end_date: "2026-12-06")
        expect(entries.map(&:scheduled_date)).to eq((Date.new(2026, 11, 30)..Date.new(2026, 12, 6)).to_a)
      end

      it "filters by days_of_week (0 = Sunday)" do
        entries = assign("workout", template_id: workout.id, start_date: monday, end_date: "2026-12-06", days_of_week: [1, 3, 0])
        expect(entries.map { |e| e.scheduled_date.to_s }).to eq(%w[2026-11-30 2026-12-02 2026-12-06])
      end

      it "accepts days_of_week as strings" do
        entries = assign("photo", start_date: monday, end_date: "2026-12-06", days_of_week: %w[2 4])
        expect(entries.map { |e| e.scheduled_date.to_s }).to eq(%w[2026-12-01 2026-12-03])
      end

      it "treats an empty days_of_week as no filter" do
        expect(assign("photo", start_date: monday, end_date: "2026-12-02", days_of_week: []).size).to eq(3)
      end

      it "replaces existing entries inside the range and leaves others alone" do
        assign("workout", template_id: workout.id, start_date: "2026-11-29", end_date: "2026-12-07")
        assign("workout", template_id: other_workout.id, start_date: monday, end_date: "2026-12-02")
        by_date = ScheduledWorkout.order(:scheduled_date).pluck(:scheduled_date, :workout_template_id).to_h
        expect(by_date[Date.new(2026, 11, 29)]).to eq(workout.id)
        expect(by_date[Date.new(2026, 12, 1)]).to eq(other_workout.id)
        expect(by_date[Date.new(2026, 12, 3)]).to eq(workout.id)
        expect(ScheduledWorkout.count).to eq(9)
      end

      it "writes the whole range in a single statement" do
        workout
        queries = []
        sub = ActiveSupport::Notifications.subscribe("sql.active_record") { |*, p| queries << p[:sql] if p[:sql] =~ /INSERT/ }
        assign("workout", template_id: workout.id, start_date: "2026-12-01", end_date: "2026-12-30")
        ActiveSupport::Notifications.unsubscribe(sub)
        expect(queries.size).to eq(1)
      end
    end

    context "validation" do
      it "rejects an unknown kind" do
        expect { assign("sleep", start_date: monday) }.to raise_error(errors::Invalid, /kind/)
      end

      it "requires a start_date" do
        expect { assign("photo", start_date: nil) }.to raise_error(errors::Invalid, /start_date is required/)
      end

      it "rejects a malformed date" do
        expect { assign("photo", start_date: "31/12/2026") }.to raise_error(errors::Invalid, /start_date must be a valid date/)
        expect { assign("photo", start_date: monday, end_date: "nope") }.to raise_error(errors::Invalid, /end_date/)
      end

      it "rejects an impossible date" do
        expect { assign("photo", start_date: "2026-02-30") }.to raise_error(errors::Invalid)
      end

      it "rejects end_date before start_date" do
        expect { assign("photo", start_date: monday, end_date: "2026-11-01") }.to raise_error(errors::Invalid, /before/)
      end

      it "rejects ranges over the limit" do
        expect { assign("photo", start_date: "2026-01-01", end_date: "2027-12-31") }.to raise_error(errors::Invalid, /limited/)
        expect(PhotoSchedule.count).to eq(0)
      end

      it "rejects invalid days_of_week" do
        [[7], [-1], %w[mon], [1.5]].each do |bad|
          expect { assign("photo", start_date: monday, end_date: "2026-12-06", days_of_week: bad) }
            .to raise_error(errors::Invalid, /days_of_week/), "expected #{bad.inspect} to be invalid"
        end
      end

      it "rejects a range with no matching weekday" do
        expect { assign("photo", start_date: monday, end_date: monday, days_of_week: [2]) }
          .to raise_error(errors::Invalid, /match/)
      end

      it "requires a template for workout and meal_plan" do
        expect { assign("workout", start_date: monday) }.to raise_error(errors::Invalid, /template_id/)
        expect { assign("meal_plan", start_date: monday) }.to raise_error(errors::Invalid, /template_id/)
      end

      it "persists nothing when validation fails" do
        expect { assign("workout", template_id: workout.id, start_date: monday, end_date: "2026-11-01") rescue nil }
          .not_to change(ScheduledWorkout, :count)
      end
    end

    context "ownership" do
      it "raises NotFound for another trainer's client" do
        stranger = create(:coaching_relationship)
        expect do
          described_class.assign(trainer: trainer, client_id: stranger.client_id, kind: "photo", start_date: monday)
        end.to raise_error(errors::NotFound, /Client/)
      end

      it "raises NotFound for a client with no relationship" do
        expect { described_class.assign(trainer: trainer, client_id: create(:user, role: :client).id, kind: "photo", start_date: monday) }
          .to raise_error(errors::NotFound)
      end

      it "raises NotFound for a missing client" do
        expect { described_class.assign(trainer: trainer, client_id: 0, kind: "photo", start_date: monday) }
          .to raise_error(errors::NotFound)
      end

      it "raises NotFound for another trainer's template" do
        foreign = create(:workout_template)
        expect { assign("workout", template_id: foreign.id, start_date: monday) }.to raise_error(errors::NotFound, /Template/)
        expect(ScheduledWorkout.count).to eq(0)
      end

      it "raises NotFound for a missing template" do
        expect { assign("meal_plan", template_id: 0, start_date: monday) }.to raise_error(errors::NotFound)
      end

      it "does not accept a workout template as a meal plan template" do
        expect { assign("meal_plan", template_id: workout.id + 10_000, start_date: monday) }.to raise_error(errors::NotFound)
      end
    end
  end

  describe ".unassign" do
    before do
      assign("workout", template_id: workout.id, start_date: monday)
      assign("meal_plan", template_id: meal_plan.id, start_date: monday)
      assign("photo", start_date: monday)
    end

    it "removes only the requested kind on that date" do
      unassign("workout", monday)
      expect(ScheduledWorkout.count).to eq(0)
      expect([ScheduledMealPlan.count, PhotoSchedule.count]).to eq([1, 1])
    end

    it "removes meal plans and photos" do
      unassign("meal_plan", monday)
      unassign("photo", monday)
      expect([ScheduledMealPlan.count, PhotoSchedule.count]).to eq([0, 0])
    end

    it "does not touch other dates" do
      assign("workout", template_id: workout.id, start_date: "2026-12-01")
      unassign("workout", monday)
      expect(ScheduledWorkout.pluck(:scheduled_date)).to eq([Date.new(2026, 12, 1)])
    end

    it "raises NotFound when nothing is scheduled" do
      expect { unassign("workout", "2027-01-01") }.to raise_error(errors::NotFound, /Nothing scheduled/)
    end

    it "raises NotFound for another trainer's client" do
      stranger = create(:coaching_relationship)
      expect { described_class.unassign(trainer: trainer, client_id: stranger.client_id, kind: "workout", date: monday) }
        .to raise_error(errors::NotFound)
      expect(ScheduledWorkout.count).to eq(1)
    end

    it "validates kind and date" do
      expect { unassign("nope", monday) }.to raise_error(errors::Invalid)
      expect { unassign("workout", nil) }.to raise_error(errors::Invalid, /scheduled_date is required/)
      expect { unassign("workout", "bad") }.to raise_error(errors::Invalid)
    end
  end
end
