require "rails_helper"

RSpec.describe "Api::V1::Exercises", type: :request do
  let(:trainer) { create(:user, role: :trainer) }

  def auth(user) = { "Authorization" => "Bearer #{JwtService.encode({ user_id: user.id })}" }

  before do
    Exercise.create!(external_id: "1", name: "Incline Dumbbell Press", body_part: "chest", sub_part: "upper_chest", equipment: "dumbbell", gif_url: "/exercises/gifs/1.gif")
    Exercise.create!(external_id: "2", name: "Barbell Bench Press", body_part: "chest", sub_part: "mid_chest", equipment: "barbell")
    Exercise.create!(external_id: "3", name: "Barbell Squat", body_part: "upper legs", sub_part: "quads", equipment: "barbell")
  end

  it "requires authentication" do
    get "/api/v1/exercises"
    expect(response).to have_http_status(:unauthorized)
  end

  it "lists exercises with filter options" do
    get "/api/v1/exercises", headers: auth(trainer)
    body = response.parsed_body
    expect(body["exercises"].size).to eq(3)
    expect(body["filters"]["body_parts"]).to contain_exactly("chest", "upper legs")
    expect(body["filters"]["sub_parts"]["chest"]).to contain_exactly("upper_chest", "mid_chest")
    expect(body["filters"]["equipment"]).to contain_exactly("barbell", "dumbbell")
  end

  it "filters by q, body_part, sub_part and equipment" do
    get "/api/v1/exercises", params: { q: "press" }, headers: auth(trainer)
    expect(response.parsed_body["exercises"].size).to eq(2)
    get "/api/v1/exercises", params: { body_part: "chest", sub_part: "upper_chest" }, headers: auth(trainer)
    expect(response.parsed_body["exercises"].pluck("name")).to eq(["Incline Dumbbell Press"])
    get "/api/v1/exercises", params: { equipment: "barbell", q: "squat" }, headers: auth(trainer)
    expect(response.parsed_body["exercises"].pluck("name")).to eq(["Barbell Squat"])
  end
end
