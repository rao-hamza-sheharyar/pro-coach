require "rails_helper"

RSpec.describe "Api::V1::WorkoutPlans", type: :request do
  let!(:rel) { create(:coaching_relationship) }
  let(:trainer) { rel.trainer }
  let(:client) { rel.client }
  let!(:bench) { Exercise.create!(external_id: "1", name: "Bench Press", body_part: "chest", sub_part: "mid_chest", equipment: "barbell") }
  let!(:row) { Exercise.create!(external_id: "2", name: "Barbell Row", body_part: "back", sub_part: "mid_back", equipment: "barbell") }
  let(:url) { "/api/v1/clients/#{client.id}/workout_plan" }

  def auth(user) = { "Authorization" => "Bearer #{JwtService.encode({ user_id: user.id })}" }

  let(:payload) do
    { name: "Hypertrophy block", notes: "Eight weeks",
      days: [{ title: "Push", exercises: [{ exercise_id: bench.id, sets: 4, reps: "8-10", rest_seconds: 90, notes: "Pause" }] },
             { title: "Pull", exercises: [{ exercise_id: row.id, sets: 3, reps: "10" }, { exercise_id: bench.id, sets: 2, reps: "12" }] }] }
  end

  it "requires a trainer who owns the client" do
    get url
    expect(response).to have_http_status(:unauthorized)
    get url, headers: auth(client)
    expect(response).to have_http_status(:forbidden)
    get url, headers: auth(create(:user, role: :trainer))
    expect(response).to have_http_status(:not_found)
  end

  it "returns null when no plan exists" do
    get url, headers: auth(trainer)
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body["workout_plan"]).to be_nil
  end

  it "creates a plan with ordered days and exercises" do
    post url, params: payload, headers: auth(trainer), as: :json
    expect(response).to have_http_status(:created)
    plan = response.parsed_body["workout_plan"]
    expect(plan["days"].pluck("title")).to eq(%w[Push Pull])
    expect(plan["days"][1]["exercises"].map { |e| e.dig("exercise", "name") }).to eq(["Barbell Row", "Bench Press"])
    expect(plan["days"][0]["exercises"][0]).to include("sets" => 4, "reps" => "8-10", "rest_seconds" => 90, "notes" => "Pause")
    get url, headers: auth(trainer)
    expect(response.parsed_body["workout_plan"]["name"]).to eq("Hypertrophy block")
  end

  it "replaces the active plan instead of adding a second one" do
    post url, params: payload, headers: auth(trainer), as: :json
    put url, params: { name: "Deload", days: [{ title: "Full body", exercises: [{ exercise_id: row.id, sets: 2, reps: "12" }] }] }, headers: auth(trainer), as: :json
    expect(response).to have_http_status(:ok)
    expect(WorkoutPlan.where(client_id: client.id).count).to eq(1)
    expect(WorkoutDay.count).to eq(1)
    expect(WorkoutDayExercise.count).to eq(1)
  end

  it "rolls back everything when an exercise is invalid" do
    post url, params: payload, headers: auth(trainer), as: :json
    bad = { name: "Broken", days: [{ title: "A", exercises: [{ exercise_id: bench.id, sets: 0, reps: "5" }] }] }
    put url, params: bad, headers: auth(trainer), as: :json
    expect(response).to have_http_status(:unprocessable_content)
    expect(response.parsed_body["errors"].first).to match(/Day 1, exercise 1/)
    expect(WorkoutPlan.find_by(client_id: client.id).name).to eq("Hypertrophy block")
    expect(WorkoutDay.count).to eq(2)
  end

  it "rejects unknown exercises and blank names" do
    post url, params: { name: "", days: [] }, headers: auth(trainer), as: :json
    expect(response).to have_http_status(:unprocessable_content)
    post url, params: { name: "X", days: [{ title: "A", exercises: [{ exercise_id: 0, sets: 3, reps: "5" }] }] }, headers: auth(trainer), as: :json
    expect(response).to have_http_status(:unprocessable_content)
  end

  describe "duration rules" do
    def day(week, title)
      { title: title, week_number: week, exercises: [{ exercise_id: bench.id, sets: 3, reps: "10" }] }
    end

    it "saves a multi-week plan grouped by week" do
      body = { name: "Block", duration_mode: "weeks", duration_value: 2, days_per_week: 2,
               days: [day(1, "Day 1"), day(1, "Day 2"), day(2, "Day 1"), day(2, "Day 2")] }
      post url, params: body, headers: auth(trainer), as: :json
      expect(response).to have_http_status(:created)
      plan = response.parsed_body["workout_plan"]
      expect(plan).to include("duration_mode" => "weeks", "duration_value" => 2, "days_per_week" => 2, "total_weeks" => 2)
      expect(plan["days"].pluck("week_number")).to eq([1, 1, 2, 2])
    end

    it "treats a month as four weeks" do
      days = (1..4).map { |w| day(w, "Day 1") }
      post url, params: { name: "Month", duration_mode: "months", duration_value: 1, days_per_week: 1, days: days }, headers: auth(trainer), as: :json
      expect(response).to have_http_status(:created)
      expect(response.parsed_body.dig("workout_plan", "total_weeks")).to eq(4)
    end

    it "rejects more than 7 days, 3 weeks, or a week missing days" do
      post url, params: { name: "Long", duration_mode: "days", duration_value: 8, days_per_week: 7, days: [] }, headers: auth(trainer), as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body["errors"].first).to match(/between 1 and 7 days/)
      post url, params: { name: "Long", duration_mode: "weeks", duration_value: 4, days_per_week: 1, days: [] }, headers: auth(trainer), as: :json
      expect(response.parsed_body["errors"].first).to match(/between 1 and 3 weeks/)
      post url, params: { name: "Short", duration_mode: "weeks", duration_value: 2, days_per_week: 2, days: [day(1, "A"), day(1, "B"), day(2, "A")] }, headers: auth(trainer), as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body["errors"].first).to match(/2 days in each of its 2 weeks/)
      expect(WorkoutPlan.count).to eq(0)
    end
  end

  describe "day types and cardio" do
    it "saves rest days without exercises and cardio on workout days" do
      days = [
        { title: "Day 1", day_type: "workout", cardio_type: "treadmill", cardio_minutes: 20, cardio_notes: "Incline 5%",
          exercises: [{ exercise_id: bench.id, sets: 3, reps: "10" }] },
        { title: "Day 2", day_type: "rest", exercises: [{ exercise_id: bench.id, sets: 3, reps: "10" }] },
        { title: "Day 3", day_type: "workout", cardio_type: "treadmill", cardio_minutes: 30, exercises: [] }
      ]
      post url, params: { name: "Mixed", duration_mode: "days", duration_value: 3, days_per_week: 3, days: days }, headers: auth(trainer), as: :json
      expect(response).to have_http_status(:created)
      saved = response.parsed_body.dig("workout_plan", "days")
      expect(saved[0]).to include("day_type" => "workout", "cardio" => { "type" => "treadmill", "minutes" => 20, "notes" => "Incline 5%" })
      expect(saved[1]).to include("day_type" => "rest", "exercises" => [], "cardio" => nil)
      expect(saved[2]["exercises"]).to eq([])
      expect(WorkoutDayExercise.count).to eq(1)
    end

    it "rejects empty workout days, bad cardio and unknown day types" do
      base = { name: "X", duration_mode: "days", duration_value: 1, days_per_week: 1 }
      post url, params: base.merge(days: [{ title: "A", day_type: "workout", exercises: [] }]), headers: auth(trainer), as: :json
      expect(response.parsed_body["errors"].first).to match(/at least one exercise or cardio/)
      post url, params: base.merge(days: [{ title: "A", day_type: "rest", cardio_type: "treadmill", exercises: [] }]), headers: auth(trainer), as: :json
      expect(response.parsed_body["errors"].first).to match(/Cardio minutes/)
      post url, params: base.merge(days: [{ title: "A", day_type: "rest", cardio_type: "rowing", cardio_minutes: 10 }]), headers: auth(trainer), as: :json
      expect(response).to have_http_status(:unprocessable_content)
      post url, params: base.merge(days: [{ title: "A", day_type: "holiday" }]), headers: auth(trainer), as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(WorkoutPlan.count).to eq(0)
    end
  end
end
