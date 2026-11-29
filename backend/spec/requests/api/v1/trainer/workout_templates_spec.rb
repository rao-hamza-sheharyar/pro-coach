require "rails_helper"

RSpec.describe "Api::V1::Trainer::WorkoutTemplates", type: :request do
  let!(:trainer) { create(:user, role: :trainer) }
  let(:other_trainer) { create(:user, role: :trainer) }
  let(:client) { create(:user, role: :client) }

  def auth(user) = { "Authorization" => "Bearer #{JwtService.encode({ user_id: user.id })}" }

  let(:exercises) do
    [{ name: "Bench Press", sets: 4, reps: "8-10", rest_seconds: 90, target_notes: "RPE 8" },
     { name: "Dips", sets: 3, reps: "AMRAP" }]
  end

  describe "auth and roles" do
    it "returns 401 without a token" do
      get "/api/v1/trainer/workout_templates"
      expect(response).to have_http_status(:unauthorized)
    end

    it "returns 403 for clients on every action" do
      t = create(:workout_template)
      get "/api/v1/trainer/workout_templates", headers: auth(client)
      expect(response).to have_http_status(:forbidden)
      post "/api/v1/trainer/workout_templates", params: { name: "x" }, headers: auth(client), as: :json
      expect(response).to have_http_status(:forbidden)
      patch "/api/v1/trainer/workout_templates/#{t.id}", params: { name: "x" }, headers: auth(client), as: :json
      expect(response).to have_http_status(:forbidden)
      delete "/api/v1/trainer/workout_templates/#{t.id}", headers: auth(client)
      expect(response).to have_http_status(:forbidden)
      expect(WorkoutTemplate.exists?(t.id)).to be true
    end
  end

  describe "POST" do
    it "creates a template with ordered nested exercises" do
      post "/api/v1/trainer/workout_templates", params: { name: "Push Day", notes: "n", exercises: exercises },
                                                 headers: auth(trainer), as: :json
      expect(response).to have_http_status(:created)
      t = response.parsed_body["workout_template"]
      expect(t["name"]).to eq("Push Day")
      expect(t["exercises"].map { |e| [e["name"], e["position"]] }).to eq([["Bench Press", 0], ["Dips", 1]])
      expect(WorkoutTemplate.find(t["id"]).trainer_id).to eq(trainer.id)
    end

    it "creates a template without exercises" do
      post "/api/v1/trainer/workout_templates", params: { name: "Empty" }, headers: auth(trainer), as: :json
      expect(response).to have_http_status(:created)
      expect(response.parsed_body["workout_template"]["exercises"]).to eq([])
    end

    it "returns 422 for a missing name" do
      post "/api/v1/trainer/workout_templates", params: { notes: "x" }, headers: auth(trainer), as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body["errors"]).to include(a_string_matching(/name/i))
    end

    it "returns 422 for an invalid exercise and persists nothing" do
      bad = exercises + [{ name: "Squat", sets: 0, reps: "5" }]
      expect do
        post "/api/v1/trainer/workout_templates", params: { name: "Bad", exercises: bad }, headers: auth(trainer), as: :json
      end.not_to change { [WorkoutTemplate.count, WorkoutExercise.count] }
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body["errors"]).to include(a_string_matching(/Exercise 3: Sets/))
    end
  end

  describe "GET" do
    it "lists only the current trainer's templates" do
      mine = create(:workout_template, trainer: trainer)
      create(:workout_template, trainer: other_trainer)
      get "/api/v1/trainer/workout_templates", headers: auth(trainer)
      expect(response.parsed_body["workout_templates"].map { |t| t["id"] }).to eq([mine.id])
    end

    it "shows a template" do
      t = create(:workout_template, trainer: trainer)
      t.workout_exercises.create!(name: "Row", sets: 3, reps: "10", position: 0)
      get "/api/v1/trainer/workout_templates/#{t.id}", headers: auth(trainer)
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body["workout_template"]["exercises"].first["name"]).to eq("Row")
    end

    it "returns 404 for another trainer's template" do
      t = create(:workout_template, trainer: other_trainer)
      get "/api/v1/trainer/workout_templates/#{t.id}", headers: auth(trainer)
      expect(response).to have_http_status(:not_found)
    end
  end

  describe "PATCH" do
    let!(:t) do
      create(:workout_template, trainer: trainer).tap do |tpl|
        tpl.workout_exercises.create!(name: "Old", sets: 3, reps: "10", position: 0)
      end
    end

    it "updates fields and replaces exercises" do
      patch "/api/v1/trainer/workout_templates/#{t.id}", params: { name: "Renamed", exercises: exercises },
                                                          headers: auth(trainer), as: :json
      expect(response).to have_http_status(:ok)
      expect(t.reload.name).to eq("Renamed")
      expect(t.workout_exercises.pluck(:name)).to eq(["Bench Press", "Dips"])
    end

    it "keeps exercises when the key is omitted" do
      patch "/api/v1/trainer/workout_templates/#{t.id}", params: { notes: "new" }, headers: auth(trainer), as: :json
      expect(t.reload.workout_exercises.pluck(:name)).to eq(["Old"])
    end

    it "clears exercises when given an empty list" do
      patch "/api/v1/trainer/workout_templates/#{t.id}", params: { exercises: [] }, headers: auth(trainer), as: :json
      expect(t.reload.workout_exercises).to be_empty
    end

    it "rolls back on an invalid exercise" do
      patch "/api/v1/trainer/workout_templates/#{t.id}",
            params: { name: "Nope", exercises: [{ name: "", sets: 3, reps: "5" }] }, headers: auth(trainer), as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(t.reload.name).not_to eq("Nope")
      expect(t.workout_exercises.pluck(:name)).to eq(["Old"])
    end

    it "returns 404 for another trainer's template" do
      patch "/api/v1/trainer/workout_templates/#{t.id}", params: { name: "Hack" }, headers: auth(other_trainer), as: :json
      expect(response).to have_http_status(:not_found)
      expect(t.reload.name).not_to eq("Hack")
    end
  end

  describe "DELETE" do
    it "deletes the template and its exercises" do
      t = create(:workout_template, trainer: trainer)
      t.workout_exercises.create!(name: "Row", sets: 3, reps: "10", position: 0)
      expect { delete "/api/v1/trainer/workout_templates/#{t.id}", headers: auth(trainer) }
        .to change(WorkoutTemplate, :count).by(-1).and change(WorkoutExercise, :count).by(-1)
      expect(response).to have_http_status(:no_content)
    end

    it "returns 404 for another trainer's template" do
      t = create(:workout_template, trainer: other_trainer)
      expect { delete "/api/v1/trainer/workout_templates/#{t.id}", headers: auth(trainer) }
        .not_to change(WorkoutTemplate, :count)
      expect(response).to have_http_status(:not_found)
    end
  end
end
