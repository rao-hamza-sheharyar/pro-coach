require "rails_helper"

RSpec.describe "Api::V1::Trainer::Schedules", type: :request do
  let!(:trainer) { create(:user, role: :trainer) }
  let!(:rel) { create(:coaching_relationship, trainer: trainer) }
  let(:client) { rel.client }
  let(:workout) { create(:workout_template, trainer: trainer) }
  let(:meal_plan) { create(:meal_plan_template, trainer: trainer) }
  let(:stranger_rel) { create(:coaching_relationship) }
  let(:headers) { auth(trainer) }

  def auth(user) = { "Authorization" => "Bearer #{JwtService.encode({ user_id: user.id })}" }
  def assign(as: headers, **params) = post("/api/v1/trainer/schedules/assign", params: params, headers: as, as: :json)
  def body = response.parsed_body

  describe "authentication and roles" do
    let(:calls) do
      {
        assign: -> (h) { post "/api/v1/trainer/schedules/assign", params: { client_id: client.id, kind: "photo", start_date: "2026-12-01" }, headers: h, as: :json },
        item: -> (h) { delete "/api/v1/trainer/schedules/item", params: { client_id: client.id, kind: "photo", scheduled_date: "2026-12-01" }, headers: h },
        index: -> (h) { get "/api/v1/trainer/clients/#{client.id}/schedules", headers: h }
      }
    end

    it "returns 401 without a token on every endpoint" do
      calls.each_value do |call|
        call.call({})
        expect(response).to have_http_status(:unauthorized)
      end
    end

    it "returns 401 with a bad token" do
      calls.each_value do |call|
        call.call({ "Authorization" => "Bearer nope" })
        expect(response).to have_http_status(:unauthorized)
      end
    end

    it "returns 403 for clients on every endpoint" do
      calls.each_value do |call|
        call.call(auth(client))
        expect(response).to have_http_status(:forbidden)
      end
      expect(PhotoSchedule.count).to eq(0)
    end
  end

  describe "POST /assign" do
    it "assigns a workout to a single date" do
      assign(client_id: client.id, kind: "workout", template_id: workout.id, start_date: "2026-12-01")
      expect(response).to have_http_status(:ok)
      expect(body["items"]).to eq([{ "kind" => "workout", "date" => "2026-12-01", "template_id" => workout.id,
                                      "template_name" => workout.name, "label" => nil }])
      expect(ScheduledWorkout.find_by(client: client).trainer_id).to eq(trainer.id)
    end

    it "assigns a meal plan" do
      assign(client_id: client.id, kind: "meal_plan", template_id: meal_plan.id, start_date: "2026-12-01")
      expect(response).to have_http_status(:ok)
      expect(body["items"].first).to include("kind" => "meal_plan", "template_name" => meal_plan.name)
    end

    it "assigns a photo day with default and custom labels" do
      assign(client_id: client.id, kind: "photo", start_date: "2026-12-01")
      expect(body["items"].first).to include("kind" => "photo", "label" => "Progress check-in photos", "template_id" => nil)
      assign(client_id: client.id, kind: "photo", start_date: "2026-12-02", label: "Front, side, back")
      expect(body["items"].first["label"]).to eq("Front, side, back")
    end

    it "fills a date range" do
      assign(client_id: client.id, kind: "workout", template_id: workout.id, start_date: "2026-11-30", end_date: "2026-12-06")
      expect(body["items"].map { |i| i["date"] }).to eq((Date.new(2026, 11, 30)..Date.new(2026, 12, 6)).map(&:to_s))
    end

    it "honours days_of_week within a range" do
      assign(client_id: client.id, kind: "workout", template_id: workout.id, start_date: "2026-11-30",
             end_date: "2026-12-13", days_of_week: [1, 4])
      expect(body["items"].map { |i| i["date"] }).to eq(%w[2026-11-30 2026-12-03 2026-12-07 2026-12-10])
    end

    it "replaces an existing assignment (upsert)" do
      other = create(:workout_template, trainer: trainer, name: "Pull Day")
      assign(client_id: client.id, kind: "workout", template_id: workout.id, start_date: "2026-12-01")
      expect { assign(client_id: client.id, kind: "workout", template_id: other.id, start_date: "2026-12-01") }
        .not_to change(ScheduledWorkout, :count)
      expect(body["items"].first["template_name"]).to eq("Pull Day")
    end

    describe "404 isolation" do
      it "for another trainer's client" do
        assign(client_id: stranger_rel.client_id, kind: "photo", start_date: "2026-12-01")
        expect(response).to have_http_status(:not_found)
        expect(PhotoSchedule.count).to eq(0)
      end

      it "for a client with no relationship" do
        assign(client_id: create(:user, role: :client).id, kind: "photo", start_date: "2026-12-01")
        expect(response).to have_http_status(:not_found)
      end

      it "for a missing client" do
        assign(client_id: 0, kind: "photo", start_date: "2026-12-01")
        expect(response).to have_http_status(:not_found)
      end

      it "for another trainer's workout template" do
        foreign = create(:workout_template)
        assign(client_id: client.id, kind: "workout", template_id: foreign.id, start_date: "2026-12-01")
        expect(response).to have_http_status(:not_found)
        expect(ScheduledWorkout.count).to eq(0)
      end

      it "for another trainer's meal plan template" do
        foreign = create(:meal_plan_template)
        assign(client_id: client.id, kind: "meal_plan", template_id: foreign.id, start_date: "2026-12-01")
        expect(response).to have_http_status(:not_found)
      end

      it "for a non-existent template" do
        assign(client_id: client.id, kind: "workout", template_id: 0, start_date: "2026-12-01")
        expect(response).to have_http_status(:not_found)
      end
    end

    describe "422 validation" do
      let(:ok) { { client_id: client.id, kind: "workout", template_id: workout.id, start_date: "2026-12-01" } }

      {
        "unknown kind" => { kind: "sleep" },
        "missing kind" => { kind: nil },
        "missing start_date" => { start_date: nil },
        "malformed start_date" => { start_date: "01/12/2026" },
        "malformed end_date" => { end_date: "soon" },
        "end before start" => { end_date: "2026-11-01" },
        "range too large" => { end_date: "2028-12-01" },
        "days_of_week out of range" => { end_date: "2026-12-07", days_of_week: [9] },
        "days_of_week not numbers" => { end_date: "2026-12-07", days_of_week: ["mon"] },
        "no weekday matches" => { days_of_week: [3] },
        "missing template_id" => { template_id: nil }
      }.each do |name, override|
        it "rejects #{name}" do
          assign(**ok.merge(override))
          expect(response).to have_http_status(:unprocessable_content)
          expect(body["errors"]).to be_an(Array).and(satisfy { |e| e.size >= 1 })
          expect(ScheduledWorkout.count).to eq(0)
        end
      end
    end
  end

  describe "DELETE /item" do
    before do
      assign(client_id: client.id, kind: "workout", template_id: workout.id, start_date: "2026-12-01")
      assign(client_id: client.id, kind: "photo", start_date: "2026-12-01")
    end

    def unassign(as: headers, **params) = delete("/api/v1/trainer/schedules/item", params: params, headers: as)

    it "removes the item and returns 204" do
      expect { unassign(client_id: client.id, kind: "workout", scheduled_date: "2026-12-01") }
        .to change(ScheduledWorkout, :count).by(-1)
      expect(response).to have_http_status(:no_content)
      expect(PhotoSchedule.count).to eq(1)
    end

    it "accepts a JSON body too" do
      delete "/api/v1/trainer/schedules/item", params: { client_id: client.id, kind: "photo", scheduled_date: "2026-12-01" },
                                                headers: headers, as: :json
      expect(response).to have_http_status(:no_content)
      expect(PhotoSchedule.count).to eq(0)
    end

    it "returns 404 when nothing is scheduled" do
      unassign(client_id: client.id, kind: "meal_plan", scheduled_date: "2026-12-01")
      expect(response).to have_http_status(:not_found)
    end

    it "returns 404 for another trainer's client and keeps their data" do
      ScheduledWorkout.create!(trainer: stranger_rel.trainer, client: stranger_rel.client,
                               workout_template: create(:workout_template, trainer: stranger_rel.trainer),
                               scheduled_date: Date.new(2026, 12, 1))
      unassign(client_id: stranger_rel.client_id, kind: "workout", scheduled_date: "2026-12-01")
      expect(response).to have_http_status(:not_found)
      expect(ScheduledWorkout.where(client: stranger_rel.client).count).to eq(1)
    end

    it "returns 422 for invalid kind or date" do
      unassign(client_id: client.id, kind: "bogus", scheduled_date: "2026-12-01")
      expect(response).to have_http_status(:unprocessable_content)
      unassign(client_id: client.id, kind: "workout", scheduled_date: "garbage")
      expect(response).to have_http_status(:unprocessable_content)
      unassign(client_id: client.id, kind: "workout")
      expect(response).to have_http_status(:unprocessable_content)
    end
  end

  describe "GET /clients/:client_id/schedules" do
    before do
      assign(client_id: client.id, kind: "photo", start_date: "2026-12-02")
      assign(client_id: client.id, kind: "workout", template_id: workout.id, start_date: "2026-12-02")
      assign(client_id: client.id, kind: "meal_plan", template_id: meal_plan.id, start_date: "2026-12-04")
      assign(client_id: client.id, kind: "workout", template_id: workout.id, start_date: "2027-02-01")
    end

    def list(id: client.id, as: headers, **query) = get("/api/v1/trainer/clients/#{id}/schedules", params: query, headers: as)

    it "lists items within from..to ordered by date then kind" do
      list(from: "2026-12-01", to: "2026-12-07")
      expect(response).to have_http_status(:ok)
      expect(body).to include("from" => "2026-12-01", "to" => "2026-12-07", "time_zone" => "Europe/London")
      expect(body["items"].map { |i| [i["date"], i["kind"]] })
        .to eq([["2026-12-02", "workout"], ["2026-12-02", "photo"], ["2026-12-04", "meal_plan"]])
    end

    it "defaults to a 7 day window starting at the client's today" do
      travel_to(Time.utc(2026, 12, 1, 9, 0)) { list }
      expect(body).to include("from" => "2026-12-01", "to" => "2026-12-07")
      expect(body["items"].size).to eq(3)
    end

    it "defaults 'from' using the client's time zone" do
      client.update!(time_zone: "Pacific/Auckland")
      travel_to(Time.utc(2026, 12, 1, 23, 30)) { list }
      expect(body["from"]).to eq("2026-12-02")
    end

    it "does not include other clients' items" do
      other = create(:coaching_relationship, trainer: trainer)
      ScheduledWorkout.create!(trainer: trainer, client: other.client, workout_template: workout, scheduled_date: Date.new(2026, 12, 3))
      list(from: "2026-12-01", to: "2026-12-07")
      expect(body["items"].size).to eq(3)
    end

    it "returns 404 for another trainer's client" do
      list(id: stranger_rel.client_id)
      expect(response).to have_http_status(:not_found)
    end

    it "returns 422 for invalid or oversized windows" do
      list(from: "xx")
      expect(response).to have_http_status(:unprocessable_content)
      list(from: "2026-12-07", to: "2026-12-01")
      expect(response).to have_http_status(:unprocessable_content)
      list(from: "2026-01-01", to: "2026-12-31")
      expect(response).to have_http_status(:unprocessable_content)
    end
  end

  it "deleting a template removes its scheduled entries (no FK error)" do
    assign(client_id: client.id, kind: "workout", template_id: workout.id, start_date: "2026-12-01")
    delete "/api/v1/trainer/workout_templates/#{workout.id}", headers: headers
    expect(response).to have_http_status(:no_content)
    expect(ScheduledWorkout.count).to eq(0)
  end
end
