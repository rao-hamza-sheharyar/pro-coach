require "rails_helper"

RSpec.describe Schedules::ClientAgenda do
  let!(:trainer) { create(:user, role: :trainer) }
  let(:client) { create(:user, role: :client, time_zone: "Europe/London") }
  let!(:rel) { create(:coaching_relationship, trainer: trainer, client: client) }
  let(:workout) do
    create(:workout_template, trainer: trainer).tap do |t|
      t.workout_exercises.create!(name: "Bench", sets: 3, reps: "8", position: 1)
      t.workout_exercises.create!(name: "Squat", sets: 3, reps: "5", position: 0)
    end
  end
  let(:meal_plan) do
    create(:meal_plan_template, trainer: trainer).tap { |t| t.meal_slots.create!(title: "Breakfast", scheduled_time: "08:00", items_summary: "Oats", position: 0) }
  end

  def agenda(**opts) = described_class.call(client: client, **opts)

  def schedule(date, workout: nil, meal: nil, photo: false)
    ScheduledWorkout.create!(trainer: trainer, client: client, workout_template: workout, scheduled_date: date) if workout
    ScheduledMealPlan.create!(trainer: trainer, client: client, meal_plan_template: meal, scheduled_date: date) if meal
    PhotoSchedule.create!(trainer: trainer, client: client, scheduled_date: date) if photo
  end

  describe "rolling window" do
    around { |ex| travel_to(Time.utc(2026, 12, 1, 12, 0)) { ex.run } }

    it "returns Today, Tomorrow and Day After by default" do
      result = agenda
      expect(result.days.map(&:date)).to eq([Date.new(2026, 12, 1), Date.new(2026, 12, 2), Date.new(2026, 12, 3)])
      expect(result.days.map(&:label)).to eq(["Today", "Tomorrow", "Day After"])
      expect(result.today).to eq(Date.new(2026, 12, 1))
      expect(result.time_zone).to eq("Europe/London")
    end

    it "includes workout (with ordered exercises), meal plan and photo flag per day" do
      schedule(Date.new(2026, 12, 1), workout: workout, meal: meal_plan, photo: true)
      day = agenda.days.first
      expect(day.workout).to eq(workout)
      expect(day.workout.workout_exercises.map(&:name)).to eq(%w[Squat Bench])
      expect(day.meal_plan.meal_slots.first.title).to eq("Breakfast")
      expect(day).to be_photo_required
      expect(day.photo.label).to eq("Progress check-in photos")
    end

    it "returns empty days when nothing is scheduled" do
      expect(agenda.days).to all(have_attributes(workout: nil, meal_plan: nil, photo_required?: false))
    end

    it "only includes the client's own schedule" do
      other = create(:coaching_relationship, trainer: trainer)
      ScheduledWorkout.create!(trainer: trainer, client: other.client, workout_template: workout, scheduled_date: Date.new(2026, 12, 1))
      expect(agenda.days.first.workout).to be_nil
    end

    it "ignores entries outside the window" do
      schedule(Date.new(2026, 12, 4), workout: workout)
      schedule(Date.new(2026, 11, 30), photo: true)
      expect(agenda.days).to all(have_attributes(workout: nil, photo_required?: false))
    end

    it "supports an explicit start_date and day count" do
      result = agenda(start_date: "2026-12-10", days: 5)
      expect(result.days.size).to eq(5)
      expect(result.days.first.date).to eq(Date.new(2026, 12, 10))
      expect(result.days.first.label).to eq("Thu 10 Dec")
    end

    it "accepts days as a string" do
      expect(agenda(days: "2").days.size).to eq(2)
    end

    it "rejects invalid days" do
      ["0", "15", "abc", "-1", "2.5"].each do |bad|
        expect { agenda(days: bad) }.to raise_error(Schedules::Errors::Invalid, /days/), "expected days=#{bad} to be invalid"
      end
    end

    it "rejects an invalid start_date" do
      expect { agenda(start_date: "tomorrow") }.to raise_error(Schedules::Errors::Invalid, /start_date/)
    end

    it "uses a constant number of queries regardless of the window size" do
      3.times { |i| schedule(Date.new(2026, 12, 1) + i, workout: workout, meal: meal_plan, photo: true) }
      count = lambda do |days|
        n = 0
        sub = ActiveSupport::Notifications.subscribe("sql.active_record") { |*, p| n += 1 unless p[:name] == "SCHEMA" }
        agenda(days: days).days.each { |d| d.workout&.workout_exercises&.to_a; d.meal_plan&.meal_slots&.to_a }
        ActiveSupport::Notifications.unsubscribe(sub)
        n
      end
      expect(count.call(3)).to eq(count.call(1))
    end
  end

  describe "time zone boundaries" do
    # 23:30 UTC on 1 Jul: already 2 Jul in London (BST), still 1 Jul in UTC-based zones west of it.
    it "uses London summer time (BST, UTC+1) for the client's today" do
      travel_to(Time.utc(2026, 7, 1, 23, 30)) do
        expect(agenda.today).to eq(Date.new(2026, 7, 2))
        expect(agenda.days.first.date).to eq(Date.new(2026, 7, 2))
      end
    end

    it "uses London winter time (GMT, UTC+0) at the same UTC instant of day" do
      travel_to(Time.utc(2026, 12, 1, 23, 30)) do
        expect(agenda.today).to eq(Date.new(2026, 12, 1))
      end
    end

    it "flips to the next day in London at midnight local time, not UTC" do
      travel_to(Time.utc(2026, 7, 1, 22, 59)) { expect(agenda.today).to eq(Date.new(2026, 7, 1)) }
      travel_to(Time.utc(2026, 7, 1, 23, 0)) { expect(agenda.today).to eq(Date.new(2026, 7, 2)) }
    end

    it "gives clients in different zones different 'today' at the same instant" do
      travel_to(Time.utc(2026, 12, 1, 23, 30)) do
        expectations = { "Europe/London" => "2026-12-01", "Asia/Tokyo" => "2026-12-02",
                         "Pacific/Auckland" => "2026-12-02", "America/Los_Angeles" => "2026-12-01" }
        expectations.each do |zone, date|
          c = create(:user, role: :client, time_zone: zone)
          expect(described_class.call(client: c).today).to eq(Date.parse(date)), "#{zone} should be #{date}"
        end
      end
    end

    it "shows the schedule matching the client's local date" do
      tokyo = create(:user, role: :client, time_zone: "Asia/Tokyo")
      create(:coaching_relationship, trainer: trainer, client: tokyo)
      ScheduledWorkout.create!(trainer: trainer, client: tokyo, workout_template: workout, scheduled_date: Date.new(2026, 12, 2))
      travel_to(Time.utc(2026, 12, 1, 23, 30)) do
        result = described_class.call(client: tokyo)
        expect(result.days.first.date).to eq(Date.new(2026, 12, 2))
        expect(result.days.first.label).to eq("Today")
        expect(result.days.first.workout).to eq(workout)
        expect(result.time_zone).to eq("Asia/Tokyo")
      end
    end

    it "falls back to Europe/London if the stored zone is unknown" do
      client.update_column(:time_zone, "Not/AZone")
      travel_to(Time.utc(2026, 7, 1, 23, 30)) { expect(agenda.today).to eq(Date.new(2026, 7, 2)) }
    end
  end
end
