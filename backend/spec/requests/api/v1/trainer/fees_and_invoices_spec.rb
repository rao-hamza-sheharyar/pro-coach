require "rails_helper"

RSpec.describe "Trainer fees and invoices", type: :request do
  let!(:trainer) { create(:user, role: :trainer) }
  let(:other_trainer) { create(:user, role: :trainer) }
  let(:headers) { { "Authorization" => "Bearer #{JwtService.encode({ user_id: trainer.id })}" } }
  let!(:rel) { create(:coaching_relationship, trainer: trainer) }
  let!(:payment) { create(:coaching_payment, coaching_relationship: rel, status: "partial", total_amount: 400, amount_paid: 150) }

  before { ActionMailer::Base.deliveries.clear }

  describe "GET /trainer/fees" do
    it "returns summary, counts and rows with client and invoice info" do
      payment.create_invoice!
      get "/api/v1/trainer/fees", headers: headers
      json = response.parsed_body
      expect(json["summary"]).to include("collected" => 150.0, "outstanding" => 250.0, "currency" => "GBP")
      expect(json["counts"]).to include("all" => 1, "partial" => 1)
      row = json["payments"].first
      expect(row).to include("is_current" => true, "status" => "partial")
      expect(row["client"]).to include("id" => rel.client_id, "full_name" => rel.client.full_name)
      expect(row["invoice"]).to include("invoice_number" => a_string_matching(/\AINV-\d{4}-\d{4}\z/))
    end

    it "filters by status and ignores other trainers' data" do
      create(:coaching_payment, coaching_relationship: create(:coaching_relationship, trainer: other_trainer))
      get "/api/v1/trainer/fees", params: { status: "paid" }, headers: headers
      expect(response.parsed_body["payments"]).to eq([])
      get "/api/v1/trainer/fees", headers: headers
      expect(response.parsed_body["payments"].size).to eq(1)
    end

    it "searches by client name or email via q" do
      get "/api/v1/trainer/fees", params: { q: rel.client.email[0, 6] }, headers: headers
      expect(response.parsed_body["payments"].size).to eq(1)
      get "/api/v1/trainer/fees", params: { q: "zzz-no-match" }, headers: headers
      expect(response.parsed_body["payments"]).to eq([])
      expect(response.parsed_body["counts"]["all"]).to eq(0)
      expect(response.parsed_body["summary"]["collected"]).to eq(150.0)
    end

    it "rejects clients and anonymous callers" do
      get "/api/v1/trainer/fees"
      expect(response).to have_http_status(:unauthorized)
      get "/api/v1/trainer/fees", headers: { "Authorization" => "Bearer #{JwtService.encode({ user_id: rel.client_id })}" }
      expect(response).to have_http_status(:forbidden)
    end
  end

  describe "POST /trainer/payments/:id/invoice" do
    it "creates then returns the same invoice" do
      post "/api/v1/trainer/payments/#{payment.id}/invoice", headers: headers
      expect(response).to have_http_status(:created)
      first = response.parsed_body["invoice"]
      expect(first).to include("invoice_number", "share_token")

      post "/api/v1/trainer/payments/#{payment.id}/invoice", headers: headers
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body["invoice"]["id"]).to eq(first["id"])
    end

    it "returns 404 for another trainer's payment" do
      post "/api/v1/trainer/payments/#{payment.id}/invoice", headers: { "Authorization" => "Bearer #{JwtService.encode({ user_id: other_trainer.id })}" }
      expect(response).to have_http_status(:not_found)
      expect(CoachingInvoice.count).to eq(0)
    end
  end

  describe "POST /trainer/invoices/:id/send" do
    let!(:invoice) { payment.create_invoice! }

    it "emails the client and stamps sent_at" do
      expect { post "/api/v1/trainer/invoices/#{invoice.id}/send", headers: headers }
        .to change { ActionMailer::Base.deliveries.size }.by(1)
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body["invoice"]).to include("sent_to" => rel.client.email)
      expect(response.parsed_body["invoice"]["sent_at"]).to be_present
    end

    it "returns 502 with a message when delivery fails" do
      allow_any_instance_of(ActionMailer::MessageDelivery).to receive(:deliver_now).and_raise(Errno::ECONNREFUSED)
      post "/api/v1/trainer/invoices/#{invoice.id}/send", headers: headers
      expect(response).to have_http_status(:bad_gateway)
      expect(invoice.reload.sent_at).to be_nil
    end

    it "returns 404 for another trainer's invoice" do
      post "/api/v1/trainer/invoices/#{invoice.id}/send", headers: { "Authorization" => "Bearer #{JwtService.encode({ user_id: other_trainer.id })}" }
      expect(response).to have_http_status(:not_found)
    end
  end

  describe "GET /invoices/:token (public)" do
    let!(:invoice) { payment.update!(notes: "internal secret"); payment.create_invoice! }

    it "returns a read-only invoice document without auth or internal notes" do
      get "/api/v1/invoices/#{invoice.share_token}"
      expect(response).to have_http_status(:ok)
      doc = response.parsed_body["invoice"]
      expect(doc).to include("invoice_number" => invoice.invoice_number, "total_amount" => 400.0, "amount_paid" => 150.0, "balance_due" => 250.0, "currency" => "GBP")
      expect(doc["trainer"]).to include("full_name" => trainer.full_name)
      expect(doc["client"]).to include("full_name" => rel.client.full_name)
      expect(response.body).not_to include("internal secret")
      expect(doc.keys).not_to include("notes", "share_token", "id")
    end

    it "returns 404 for an unknown token" do
      get "/api/v1/invoices/nope"
      expect(response).to have_http_status(:not_found)
    end
  end
end
