require "rails_helper"

RSpec.describe "Api::V1::Client::Agenda", type: :request do
  let!(:trainer) { create(:user, role: :trainer) }
  let(:client) { create(:user, role: :client, time_zone: "Europe/London") }
  let!(:rel) { create(:coaching_relationship, trainer: trainer, client: client) }
  let(:workout) do
    create(:workout_template, trainer: trainer).tap { |t| t.workout_exercises.create!(name: "Squat", sets: 5, reps: "5", position: 0) }
  end
  let(:meal_plan) do
    create(:meal_plan_template, trainer: trainer).tap { |t| t.meal_slots.create!(title: "Lunch", scheduled_time: "13:00", items_summary: "Rice", position: 0) }
  end

  def auth(user) = { "Authorization" => "Bearer #{JwtService.encode({ user_id: user.id })}" }
  def agenda(as: auth(client), **query) = get("/api/v1/client/agenda", params: query, headers: as)
  def body = response.parsed_body

  it "returns 401 without a token" do
    agenda(as: {})
    expect(response).to have_http_status(:unauthorized)
  end

  it "returns 403 for trainers" do
    agenda(as: auth(trainer))
    expect(response).to have_http_status(:forbidden)
  end

  it "returns a 3-day agenda with workout, meal plan and photo flag" do
    travel_to(Time.utc(2026, 12, 1, 10, 0)) do
      ScheduledWorkout.create!(trainer: trainer, client: client, workout_template: workout, scheduled_date: "2026-12-01")
      ScheduledMealPlan.create!(trainer: trainer, client: client, meal_plan_template: meal_plan, scheduled_date: "2026-12-02")
      PhotoSchedule.create!(trainer: trainer, client: client, scheduled_date: "2026-12-03", label: "Front pose")
      agenda
    end
    expect(response).to have_http_status(:ok)
    expect(body).to include("time_zone" => "Europe/London", "today" => "2026-12-01")
    days = body["agenda"]
    expect(days.map { |d| [d["date"], d["label"]] }).to eq([["2026-12-01", "Today"], ["2026-12-02", "Tomorrow"], ["2026-12-03", "Day After"]])
    expect(days[0]["workout"]["exercises"].first).to include("name" => "Squat", "sets" => 5)
    expect(days[0]).to include("meal_plan" => nil, "photo_required" => false)
    expect(days[1]["meal_plan"]["meal_slots"].first).to include("title" => "Lunch", "scheduled_time" => "13:00")
    expect(days[2]).to include("workout" => nil, "photo_required" => true, "photo_label" => "Front pose")
  end

  it "returns empty days for a client with no schedule or trainer" do
    loner = create(:user, role: :client)
    agenda(as: auth(loner))
    expect(response).to have_http_status(:ok)
    expect(body["agenda"].size).to eq(3)
    expect(body["agenda"]).to all(include("workout" => nil, "meal_plan" => nil, "photo_required" => false))
  end

  it "never leaks another client's schedule" do
    other = create(:coaching_relationship, trainer: trainer)
    travel_to(Time.utc(2026, 12, 1, 10, 0)) do
      ScheduledWorkout.create!(trainer: trainer, client: other.client, workout_template: workout, scheduled_date: "2026-12-01")
      agenda
    end
    expect(body["agenda"].first["workout"]).to be_nil
  end

  describe "time zones" do
    it "evaluates 'today' in the client's zone (London summer time)" do
      travel_to(Time.utc(2026, 7, 1, 23, 30)) { agenda }
      expect(body["today"]).to eq("2026-07-02")
      expect(body["agenda"].first).to include("date" => "2026-07-02", "label" => "Today")
    end

    it "differs between London and other zones at the same instant" do
      results = {}
      travel_to(Time.utc(2026, 12, 1, 23, 30)) do
        %w[Europe/London Asia/Tokyo America/Los_Angeles].each do |zone|
          client.update!(time_zone: zone)
          agenda
          results[zone] = body["today"]
        end
      end
      expect(results).to eq("Europe/London" => "2026-12-01", "Asia/Tokyo" => "2026-12-02", "America/Los_Angeles" => "2026-12-01")
    end

    it "shows the entry scheduled for the client's local today" do
      client.update!(time_zone: "Pacific/Auckland")
      ScheduledWorkout.create!(trainer: trainer, client: client, workout_template: workout, scheduled_date: "2026-12-02")
      travel_to(Time.utc(2026, 12, 1, 23, 30)) { agenda }
      expect(body["agenda"].first).to include("date" => "2026-12-02", "label" => "Today")
      expect(body["agenda"].first["workout"]["name"]).to eq(workout.name)
    end
  end

  describe "params" do
    it "supports start_date and days" do
      agenda(start_date: "2026-12-10", days: 5)
      expect(body["agenda"].map { |d| d["date"] }).to eq(%w[2026-12-10 2026-12-11 2026-12-12 2026-12-13 2026-12-14])
    end

    ["0", "15", "abc", "-2"].each do |bad|
      it "returns 422 for days=#{bad}" do
        agenda(days: bad)
        expect(response).to have_http_status(:unprocessable_content)
        expect(body["errors"].first).to match(/days/)
      end
    end

    it "returns 422 for a bad start_date" do
      agenda(start_date: "next week")
      expect(response).to have_http_status(:unprocessable_content)
    end
  end
end
