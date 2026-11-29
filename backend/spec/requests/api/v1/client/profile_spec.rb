require "rails_helper"

RSpec.describe "Api::V1::Client::Profile", type: :request do
  def auth(user) = { "Authorization" => "Bearer #{JwtService.encode({ user_id: user.id })}" }

  it "returns the client's relationship and trainer" do
    rel = create(:coaching_relationship, goal: "Marathon")
    get "/api/v1/client/profile", headers: auth(rel.client)

    expect(response).to have_http_status(:ok)
    body = response.parsed_body
    expect(body["relationship"]).to include("goal" => "Marathon", "status" => "active", "starting_weight_kg" => 80.5)
    expect(body["trainer"]).to eq("id" => rel.trainer.id, "full_name" => rel.trainer.full_name, "email" => rel.trainer.email)
  end

  it "does not expose another client's data" do
    create(:coaching_relationship, goal: "Secret")
    mine = create(:coaching_relationship, goal: "Mine")
    get "/api/v1/client/profile", headers: auth(mine.client)
    expect(response.parsed_body["relationship"]["goal"]).to eq("Mine")
  end

  it "returns nulls when the client has no trainer yet" do
    get "/api/v1/client/profile", headers: auth(create(:user, role: :client))
    expect(response).to have_http_status(:ok)
    expect(response.parsed_body).to eq("relationship" => nil, "trainer" => nil)
  end

  it "returns 403 for a trainer" do
    get "/api/v1/client/profile", headers: auth(create(:user, role: :trainer))
    expect(response).to have_http_status(:forbidden)
  end

  it "returns 401 without a token" do
    get "/api/v1/client/profile"
    expect(response).to have_http_status(:unauthorized)
  end
end
