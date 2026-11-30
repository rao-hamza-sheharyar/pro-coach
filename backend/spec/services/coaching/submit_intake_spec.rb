require "rails_helper"

RSpec.describe Coaching::SubmitIntake do
  let!(:rel) { create(:coaching_relationship) }
  let(:attrs) do
    { age: 28, sex: "male", height_cm: 180, weight_kg: 85, primary_goal: "Cut", training_days_per_week: 5,
      past_history_summary: "Lifted for 3 years." }
  end

  it "stores the intake and marks it completed" do
    result = described_class.call(token: rel.intake_token, attrs: attrs)
    expect(result).to be_success
    expect(rel.reload.intake_completed_at).to be_present
    expect(rel.intake.past_history_summary).to eq("Lifted for 3 years.")
  end

  it "fails for an unknown token" do
    result = described_class.call(token: "nope", attrs: attrs)
    expect(result).not_to be_success
    expect(result.relationship).to be_nil
  end

  it "does not mark completion when invalid" do
    result = described_class.call(token: rel.intake_token, attrs: attrs.merge(age: nil))
    expect(result).not_to be_success
    expect(rel.reload.intake_completed_at).to be_nil
    expect(ClientIntake.count).to eq(0)
  end

  it "updates rather than duplicates on resubmission" do
    described_class.call(token: rel.intake_token, attrs: attrs)
    described_class.call(token: rel.intake_token, attrs: attrs.merge(weight_kg: 83))
    expect(ClientIntake.count).to eq(1)
    expect(rel.intake.reload.weight_kg).to eq(83)
  end

  context "with a contest_prep client" do
    let!(:rel) { create(:coaching_relationship, client_track: "contest_prep", prep_category: "natural") }

    it "syncs contest name and show date" do
      described_class.call(token: rel.intake_token, attrs: attrs.merge(contest_name: "City Classic", show_date: "2027-05-01"))
      expect(rel.reload).to have_attributes(contest_name: "City Classic", show_date: Date.new(2027, 5, 1))
    end

    it "keeps trainer-entered details when the client is undecided" do
      rel.update!(contest_name: "Trainer Set", show_date: Date.new(2027, 4, 1))
      described_class.call(token: rel.intake_token, attrs: attrs.merge(contest_name: "", show_date: ""))
      expect(rel.reload).to have_attributes(contest_name: "Trainer Set", show_date: Date.new(2027, 4, 1))
    end
  end

  it "ignores contest fields for general_fitness clients" do
    described_class.call(token: rel.intake_token, attrs: attrs.merge(contest_name: "X", show_date: "2027-05-01"))
    expect(rel.reload).to have_attributes(contest_name: nil, show_date: nil)
  end
end
