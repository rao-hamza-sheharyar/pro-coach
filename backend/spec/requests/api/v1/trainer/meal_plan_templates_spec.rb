require "rails_helper"

RSpec.describe "Api::V1::Trainer::MealPlanTemplates", type: :request do
  let!(:trainer) { create(:user, role: :trainer) }
  let(:other_trainer) { create(:user, role: :trainer) }
  let(:client) { create(:user, role: :client) }

  def auth(user) = { "Authorization" => "Bearer #{JwtService.encode({ user_id: user.id })}" }

  let(:slots) do
    [{ title: "Breakfast", scheduled_time: "08:30", items_summary: "Oats, whey, banana" },
     { title: "Lunch", scheduled_time: "13:00", items_summary: "Chicken, rice, greens" }]
  end
  let(:params) { { name: "Cut", daily_calories: 2000, protein_g: 150, carbs_g: 200, fats_g: 60, notes: "n", meal_slots: slots } }

  describe "auth and roles" do
    it "returns 401 without a token" do
      get "/api/v1/trainer/meal_plan_templates"
      expect(response).to have_http_status(:unauthorized)
    end

    it "returns 403 for clients on every action" do
      t = create(:meal_plan_template)
      get "/api/v1/trainer/meal_plan_templates", headers: auth(client)
      expect(response).to have_http_status(:forbidden)
      post "/api/v1/trainer/meal_plan_templates", params: params, headers: auth(client), as: :json
      expect(response).to have_http_status(:forbidden)
      patch "/api/v1/trainer/meal_plan_templates/#{t.id}", params: { name: "x" }, headers: auth(client), as: :json
      expect(response).to have_http_status(:forbidden)
      delete "/api/v1/trainer/meal_plan_templates/#{t.id}", headers: auth(client)
      expect(response).to have_http_status(:forbidden)
      expect(MealPlanTemplate.exists?(t.id)).to be true
    end
  end

  describe "POST" do
    it "creates a template with ordered nested slots" do
      post "/api/v1/trainer/meal_plan_templates", params: params, headers: auth(trainer), as: :json
      expect(response).to have_http_status(:created)
      t = response.parsed_body["meal_plan_template"]
      expect(t).to include("name" => "Cut", "daily_calories" => 2000, "protein_g" => 150)
      expect(t["meal_slots"].map { |s| [s["title"], s["scheduled_time"], s["position"]] })
        .to eq([["Breakfast", "08:30", 0], ["Lunch", "13:00", 1]])
      expect(MealPlanTemplate.find(t["id"]).trainer_id).to eq(trainer.id)
    end

    it "returns 422 for a missing name" do
      post "/api/v1/trainer/meal_plan_templates", params: params.except(:name), headers: auth(trainer), as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body["errors"]).to include(a_string_matching(/name/i))
    end

    it "returns 422 for negative macros" do
      post "/api/v1/trainer/meal_plan_templates", params: params.merge(protein_g: -5), headers: auth(trainer), as: :json
      expect(response).to have_http_status(:unprocessable_content)
    end

    it "returns 422 for a bad slot time or missing items and persists nothing" do
      bad = slots + [{ title: "Snack", scheduled_time: "25:99", items_summary: "" }]
      expect { post "/api/v1/trainer/meal_plan_templates", params: params.merge(meal_slots: bad), headers: auth(trainer), as: :json }
        .not_to change { [MealPlanTemplate.count, MealSlot.count] }
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body["errors"]).to include(a_string_matching(/Meal slot 3: Scheduled time/))
    end
  end

  describe "GET" do
    it "lists only the current trainer's templates" do
      mine = create(:meal_plan_template, trainer: trainer)
      create(:meal_plan_template, trainer: other_trainer)
      get "/api/v1/trainer/meal_plan_templates", headers: auth(trainer)
      expect(response.parsed_body["meal_plan_templates"].map { |t| t["id"] }).to eq([mine.id])
    end

    it "returns 404 for another trainer's template" do
      t = create(:meal_plan_template, trainer: other_trainer)
      get "/api/v1/trainer/meal_plan_templates/#{t.id}", headers: auth(trainer)
      expect(response).to have_http_status(:not_found)
    end
  end

  describe "PATCH" do
    let!(:t) do
      create(:meal_plan_template, trainer: trainer).tap do |tpl|
        tpl.meal_slots.create!(title: "Old", items_summary: "x", position: 0)
      end
    end

    it "updates fields and replaces slots" do
      patch "/api/v1/trainer/meal_plan_templates/#{t.id}", params: { name: "Bulk", daily_calories: 3200, meal_slots: slots },
                                                            headers: auth(trainer), as: :json
      expect(response).to have_http_status(:ok)
      expect(t.reload).to have_attributes(name: "Bulk", daily_calories: 3200)
      expect(t.meal_slots.pluck(:title)).to eq(%w[Breakfast Lunch])
    end

    it "keeps slots when the key is omitted" do
      patch "/api/v1/trainer/meal_plan_templates/#{t.id}", params: { notes: "new" }, headers: auth(trainer), as: :json
      expect(t.reload.meal_slots.pluck(:title)).to eq(["Old"])
    end

    it "rolls back on an invalid slot" do
      patch "/api/v1/trainer/meal_plan_templates/#{t.id}",
            params: { name: "Nope", meal_slots: [{ title: "", items_summary: "x" }] }, headers: auth(trainer), as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(t.reload.name).not_to eq("Nope")
      expect(t.meal_slots.pluck(:title)).to eq(["Old"])
    end

    it "returns 404 for another trainer's template" do
      patch "/api/v1/trainer/meal_plan_templates/#{t.id}", params: { name: "Hack" }, headers: auth(other_trainer), as: :json
      expect(response).to have_http_status(:not_found)
    end
  end

  describe "DELETE" do
    it "deletes the template and its slots" do
      t = create(:meal_plan_template, trainer: trainer)
      t.meal_slots.create!(title: "A", items_summary: "x", position: 0)
      expect { delete "/api/v1/trainer/meal_plan_templates/#{t.id}", headers: auth(trainer) }
        .to change(MealPlanTemplate, :count).by(-1).and change(MealSlot, :count).by(-1)
      expect(response).to have_http_status(:no_content)
    end

    it "returns 404 for another trainer's template" do
      t = create(:meal_plan_template, trainer: other_trainer)
      expect { delete "/api/v1/trainer/meal_plan_templates/#{t.id}", headers: auth(trainer) }
        .not_to change(MealPlanTemplate, :count)
      expect(response).to have_http_status(:not_found)
    end
  end
end
