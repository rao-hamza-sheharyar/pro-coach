require "rails_helper"

RSpec.describe "Api::V1::Auth", type: :request do
  let(:valid_params) do
    { full_name: "Jane Doe", email: "Jane@Example.com", password: "password123",
      role: "trainer", time_zone: "Europe/London" }
  end

  describe "POST /api/v1/auth/signup" do
    it "creates a user and returns token + user" do
      post "/api/v1/auth/signup", params: valid_params, as: :json
      expect(response).to have_http_status(:created)
      body = response.parsed_body
      expect(body["token"]).to be_present
      expect(body["user"]).to include("email" => "jane@example.com", "role" => "trainer")
      expect(body["user"]).not_to have_key("password_digest")
    end

    it "rejects a duplicate email" do
      create(:user, email: "jane@example.com")
      post "/api/v1/auth/signup", params: valid_params, as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body["errors"]).to include(a_string_matching(/email/i))
    end

    it "rejects a bad time zone" do
      post "/api/v1/auth/signup", params: valid_params.merge(time_zone: "Mars/Olympus"), as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body["errors"]).to include(a_string_matching(/time zone/i))
    end
  end

  describe "POST /api/v1/auth/login" do
    let!(:user) { create(:user, email: "jane@example.com", password: "password123") }

    it "returns a token for valid credentials" do
      post "/api/v1/auth/login", params: { email: "jane@example.com", password: "password123" }, as: :json
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body["token"]).to be_present
      expect(response.parsed_body["user"]["id"]).to eq(user.id)
    end

    it "returns 401 for invalid credentials" do
      post "/api/v1/auth/login", params: { email: "jane@example.com", password: "wrong" }, as: :json
      expect(response).to have_http_status(:unauthorized)
      expect(response.parsed_body["error"]).to be_present
    end
  end

  describe "GET /api/v1/auth/me" do
    let(:user) { create(:user) }

    it "returns the user for a valid token" do
      get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{JwtService.encode({ user_id: user.id })}" }
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body["user"]["id"]).to eq(user.id)
    end

    it "returns 401 with no token" do
      get "/api/v1/auth/me"
      expect(response).to have_http_status(:unauthorized)
    end

    it "returns 401 with a bad token" do
      get "/api/v1/auth/me", headers: { "Authorization" => "Bearer garbage" }
      expect(response).to have_http_status(:unauthorized)
    end
  end
end
