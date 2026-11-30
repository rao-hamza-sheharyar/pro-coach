require "rails_helper"

RSpec.describe "Api::V1::Intakes", type: :request do
  let!(:rel) { create(:coaching_relationship, client_track: "contest_prep", prep_category: "enhanced") }
  let(:body) do
    { age: 30, sex: "female", height_cm: 165, weight_kg: 60, primary_goal: "Stage ready", training_days_per_week: 6,
      wake_time: "05:30", contest_name: "Open Cup", show_date: "2027-06-12" }
  end

  describe "GET /api/v1/intake/:token" do
    it "returns minimal public details without auth" do
      get "/api/v1/intake/#{rel.intake_token}"
      expect(response).to have_http_status(:ok)
      json = response.parsed_body
      expect(json).to include("client_name" => rel.client.full_name, "client_track" => "contest_prep", "completed" => false)
      expect(json.keys).not_to include("email", "intake", "goal", "notes")
    end

    it "returns 404 for an unknown token" do
      get "/api/v1/intake/unknown"
      expect(response).to have_http_status(:not_found)
    end
  end

  describe "POST /api/v1/intake/:token" do
    it "stores the intake, syncs contest details and marks completed" do
      post "/api/v1/intake/#{rel.intake_token}", params: body, as: :json
      expect(response).to have_http_status(:created)
      expect(rel.reload).to have_attributes(contest_name: "Open Cup", show_date: Date.new(2027, 6, 12))
      expect(rel.intake_completed_at).to be_present
      get "/api/v1/intake/#{rel.intake_token}"
      expect(response.parsed_body["completed"]).to be(true)
    end

    it "returns 422 with errors for invalid input" do
      post "/api/v1/intake/#{rel.intake_token}", params: body.merge(age: 3), as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body["errors"].join).to match(/Age/)
    end

    it "returns 404 for an unknown token and creates nothing" do
      expect { post "/api/v1/intake/nope", params: body, as: :json }.not_to change(ClientIntake, :count)
      expect(response).to have_http_status(:not_found)
    end

    it "cannot write to another relationship via params" do
      other = create(:coaching_relationship)
      post "/api/v1/intake/#{rel.intake_token}", params: body.merge(coaching_relationship_id: other.id), as: :json
      expect(other.reload.intake).to be_nil
      expect(rel.reload.intake).to be_present
    end
  end
end
