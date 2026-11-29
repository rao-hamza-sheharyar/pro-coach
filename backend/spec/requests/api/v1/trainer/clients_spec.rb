require "rails_helper"

RSpec.describe "Api::V1::Trainer::Clients", type: :request do
  let!(:trainer) { create(:user, role: :trainer, time_zone: "America/New_York") }
  let(:other_trainer) { create(:user, role: :trainer) }
  let(:headers) { { "Authorization" => "Bearer #{JwtService.encode({ user_id: trainer.id })}" } }

  def auth(user) = { "Authorization" => "Bearer #{JwtService.encode({ user_id: user.id })}" }

  describe "GET /api/v1/trainer/clients" do
    it "lists only the current trainer's clients" do
      mine = create(:coaching_relationship, trainer: trainer)
      create(:coaching_relationship, trainer: other_trainer)

      get "/api/v1/trainer/clients", headers: headers
      expect(response).to have_http_status(:ok)
      clients = response.parsed_body["clients"]
      expect(clients.size).to eq(1)
      expect(clients.first["client"]["id"]).to eq(mine.client_id)
      expect(clients.first["relationship"]).to include("status" => "active", "goal" => "Lose 5kg")
    end

    it "returns 403 for a client" do
      get "/api/v1/trainer/clients", headers: auth(create(:user, role: :client))
      expect(response).to have_http_status(:forbidden)
    end

    it "returns 401 without a token" do
      get "/api/v1/trainer/clients"
      expect(response).to have_http_status(:unauthorized)
    end
  end

  describe "POST /api/v1/trainer/clients" do
    let(:params) { { full_name: "Bob Client", email: "Bob@Example.com", goal: "Run 5k", starting_weight_kg: 90.25 } }

    it "creates a client linked to the trainer with a temp password" do
      expect { post "/api/v1/trainer/clients", params: params, headers: headers, as: :json }
        .to change(User, :count).by(1).and change(CoachingRelationship, :count).by(1)

      expect(response).to have_http_status(:created)
      body = response.parsed_body
      expect(body["temp_password"]).to be_present
      expect(body["client"]).to include("email" => "bob@example.com", "time_zone" => "America/New_York")
      expect(body["relationship"]).to include("trainer_id" => trainer.id, "status" => "active", "starting_weight_kg" => 90.25)

      post "/api/v1/auth/login", params: { email: "bob@example.com", password: body["temp_password"] }, as: :json
      expect(response).to have_http_status(:ok)
    end

    it "returns 422 for a duplicate email and creates nothing" do
      create(:user, email: "bob@example.com")
      expect { post "/api/v1/trainer/clients", params: params, headers: headers, as: :json }
        .not_to change(CoachingRelationship, :count)
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body["errors"]).to include(a_string_matching(/email/i))
    end

    it "returns 403 for a client" do
      post "/api/v1/trainer/clients", params: params, headers: auth(create(:user, role: :client)), as: :json
      expect(response).to have_http_status(:forbidden)
    end
  end

  describe "PATCH /api/v1/trainer/clients/:id" do
    let!(:rel) { create(:coaching_relationship, trainer: trainer) }

    it "updates status, goal and notes" do
      patch "/api/v1/trainer/clients/#{rel.client_id}", params: { status: "paused", goal: "Gain muscle", notes: "Knee injury" },
                                                         headers: headers, as: :json
      expect(response).to have_http_status(:ok)
      expect(rel.reload).to have_attributes(status: "paused", goal: "Gain muscle", notes: "Knee injury")
    end

    it "ignores attributes that are not updatable" do
      patch "/api/v1/trainer/clients/#{rel.client_id}", params: { starting_weight_kg: 1, trainer_id: other_trainer.id },
                                                         headers: headers, as: :json
      expect(rel.reload.starting_weight_kg.to_f).to eq(80.5)
      expect(rel.trainer_id).to eq(trainer.id)
    end

    it "rejects an invalid status" do
      patch "/api/v1/trainer/clients/#{rel.client_id}", params: { status: "bogus" }, headers: headers, as: :json
      expect(response).to have_http_status(:unprocessable_content)
    end

    it "returns 404 for another trainer's client" do
      patch "/api/v1/trainer/clients/#{rel.client_id}", params: { status: "paused" }, headers: auth(other_trainer), as: :json
      expect(response).to have_http_status(:not_found)
      expect(rel.reload.status).to eq("active")
    end

    it "returns 403 for a client" do
      patch "/api/v1/trainer/clients/#{rel.client_id}", params: { status: "paused" }, headers: auth(rel.client), as: :json
      expect(response).to have_http_status(:forbidden)
    end
  end
end
