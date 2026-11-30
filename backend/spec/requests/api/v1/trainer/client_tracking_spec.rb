require "rails_helper"

RSpec.describe "Trainer client tracking, fees and intake", type: :request do
  let!(:trainer) { create(:user, role: :trainer) }
  let(:other_trainer) { create(:user, role: :trainer) }
  let(:headers) { { "Authorization" => "Bearer #{JwtService.encode({ user_id: trainer.id })}" } }
  let(:payment) do
    { status: "paid", total_amount: 400, amount_paid: 400, paid_on: "2026-11-01", cycle_weeks: 8, cycle_start_date: "2026-11-01" }
  end

  describe "GET /trainer/clients" do
    it "lists contest_prep clients first and includes payment and intake token" do
      gen = create(:coaching_relationship, trainer: trainer)
      prep = create(:coaching_relationship, trainer: trainer, client_track: "contest_prep", prep_category: "natural")
      create(:coaching_payment, coaching_relationship: prep)

      get "/api/v1/trainer/clients", headers: headers
      rows = response.parsed_body["clients"]
      expect(rows.map { |r| r["client"]["id"] }).to eq([prep.client_id, gen.client_id])
      expect(rows.first["relationship"]).to include("client_track" => "contest_prep", "prep_category" => "natural", "intake_token" => prep.intake_token)
      expect(rows.first["payment"]).to include("status" => "paid", "renewal_date" => "2026-11-29")
      expect(rows.last["payment"]).to be_nil
    end
  end

  describe "POST /trainer/clients" do
    let(:params) { { full_name: "Cara", email: "cara@example.com", client_track: "contest_prep", prep_category: "enhanced" } }

    it "creates a contest_prep client with an intake token and optional contest details" do
      post "/api/v1/trainer/clients", params: params, headers: headers, as: :json
      expect(response).to have_http_status(:created)
      expect(response.parsed_body["relationship"]).to include("client_track" => "contest_prep", "contest_name" => nil, "show_date" => nil)
      expect(response.parsed_body["relationship"]["intake_token"]).to be_present
    end

    it "rejects contest_prep without a category" do
      post "/api/v1/trainer/clients", params: params.except(:prep_category), headers: headers, as: :json
      expect(response).to have_http_status(:unprocessable_content)
    end

    it "creates the first payment with the client" do
      expect do
        post "/api/v1/trainer/clients", params: params.merge(payment: payment), headers: headers, as: :json
      end.to change(CoachingPayment, :count).by(1)
      expect(response.parsed_body["payment"]).to include("renewal_date" => "2026-12-27", "currency" => "GBP")
    end

    it "rolls everything back when the payment is invalid" do
      expect do
        post "/api/v1/trainer/clients", params: params.merge(payment: payment.merge(amount_paid: 999)), headers: headers, as: :json
      end.not_to change(User, :count)
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body["errors"].join).to match(/Payment/)
    end
  end

  describe "PATCH /trainer/clients/:id" do
    let!(:rel) { create(:coaching_relationship, trainer: trainer, client_track: "contest_prep", prep_category: "natural", contest_name: "A", show_date: Date.new(2027, 1, 1)) }

    it "updates and clears contest details" do
      patch "/api/v1/trainer/clients/#{rel.client_id}", params: { contest_name: "B", show_date: "2027-02-02" }, headers: headers, as: :json
      expect(response.parsed_body["relationship"]).to include("contest_name" => "B", "show_date" => "2027-02-02")
      patch "/api/v1/trainer/clients/#{rel.client_id}", params: { contest_name: nil, show_date: nil }, headers: headers, as: :json
      expect(response.parsed_body["relationship"]).to include("contest_name" => nil, "show_date" => nil)
    end

    it "changes track" do
      patch "/api/v1/trainer/clients/#{rel.client_id}", params: { client_track: "general_fitness" }, headers: headers, as: :json
      expect(response.parsed_body["relationship"]).to include("client_track" => "general_fitness", "prep_category" => nil)
    end

    it "returns 404 for another trainer's client" do
      other = create(:coaching_relationship, trainer: other_trainer)
      patch "/api/v1/trainer/clients/#{other.client_id}", params: { contest_name: "x" }, headers: headers, as: :json
      expect(response).to have_http_status(:not_found)
    end
  end

  describe "GET /trainer/clients/:id" do
    let!(:rel) { create(:coaching_relationship, trainer: trainer) }

    it "returns intake and payment history newest first" do
      create(:coaching_payment, coaching_relationship: rel, cycle_start_date: Date.new(2026, 9, 1))
      create(:coaching_payment, coaching_relationship: rel, cycle_start_date: Date.new(2026, 11, 1))
      Coaching::SubmitIntake.call(token: rel.intake_token, attrs: { age: 30, sex: "male", height_cm: 180, weight_kg: 80, primary_goal: "Cut", training_days_per_week: 4, past_history_summary: "History" })

      get "/api/v1/trainer/clients/#{rel.client_id}", headers: headers
      json = response.parsed_body
      expect(json["payments"].map { |p| p["cycle_start_date"] }).to eq(%w[2026-11-01 2026-09-01])
      expect(json["intake"]).to include("primary_goal" => "Cut", "past_history_summary" => "History", "weight_kg" => 80.0)
    end

    it "returns a null intake before submission and 404 for others' clients" do
      get "/api/v1/trainer/clients/#{rel.client_id}", headers: headers
      expect(response.parsed_body["intake"]).to be_nil
      other = create(:coaching_relationship, trainer: other_trainer)
      get "/api/v1/trainer/clients/#{other.client_id}", headers: headers
      expect(response).to have_http_status(:not_found)
    end
  end

  describe "payments" do
    let!(:rel) { create(:coaching_relationship, trainer: trainer) }

    it "records a renewal while keeping earlier payments" do
      create(:coaching_payment, coaching_relationship: rel)
      post "/api/v1/trainer/clients/#{rel.client_id}/payments", params: payment.merge(cycle_start_date: "2026-11-29", paid_on: "2026-11-29"), headers: headers, as: :json
      expect(response).to have_http_status(:created)
      get "/api/v1/trainer/clients/#{rel.client_id}/payments", headers: headers
      expect(response.parsed_body["payments"].size).to eq(2)
    end

    it "allows editing the renewal date" do
      pay = create(:coaching_payment, coaching_relationship: rel)
      patch "/api/v1/trainer/clients/#{rel.client_id}/payments/#{pay.id}", params: { renewal_date: "2027-01-15" }, headers: headers, as: :json
      expect(response.parsed_body["payment"]["renewal_date"]).to eq("2027-01-15")
    end

    it "validates input and scopes to the trainer" do
      post "/api/v1/trainer/clients/#{rel.client_id}/payments", params: payment.merge(amount_paid: 9999), headers: headers, as: :json
      expect(response).to have_http_status(:unprocessable_content)
      other = create(:coaching_relationship, trainer: other_trainer)
      post "/api/v1/trainer/clients/#{other.client_id}/payments", params: payment, headers: headers, as: :json
      expect(response).to have_http_status(:not_found)
    end

    it "forbids clients" do
      client_headers = { "Authorization" => "Bearer #{JwtService.encode({ user_id: rel.client_id })}" }
      get "/api/v1/trainer/clients/#{rel.client_id}/payments", headers: client_headers
      expect(response).to have_http_status(:forbidden)
    end
  end
end

RSpec.describe "Trainer countdowns", type: :request do
  include ActiveSupport::Testing::TimeHelpers

  it "computes weeks_out and days_until_renewal in the trainer's time zone" do
    trainer = create(:user, role: :trainer, time_zone: "Pacific/Auckland")
    rel = create(:coaching_relationship, trainer: trainer, client_track: "contest_prep", prep_category: "natural", show_date: Date.new(2026, 12, 20))
    create(:coaching_payment, coaching_relationship: rel, cycle_start_date: Date.new(2026, 11, 1), renewal_date: Date.new(2026, 12, 1))
    headers = { "Authorization" => "Bearer #{JwtService.encode({ user_id: trainer.id })}" }

    # 23:00 UTC on 30 Nov is already 1 Dec in Auckland.
    travel_to(Time.utc(2026, 11, 30, 23, 0)) { get "/api/v1/trainer/clients", headers: headers }
    row = response.parsed_body["clients"].first
    expect(row["relationship"]).to include("days_to_show" => 19, "weeks_out" => 3)
    expect(row["payment"]["days_until_renewal"]).to eq(0)
  end
end
