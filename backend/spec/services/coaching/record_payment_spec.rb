require "rails_helper"

RSpec.describe Coaching::RecordPayment do
  let!(:rel) { create(:coaching_relationship) }
  let(:attrs) do
    { status: "paid", total_amount: 400, amount_paid: 400, paid_on: "2026-11-01", cycle_weeks: 12,
      cycle_start_date: "2026-11-01", payment_method: "bank" }
  end

  it "creates a payment with an auto renewal date" do
    result = described_class.call(relationship: rel, attrs: attrs)
    expect(result).to be_success
    expect(result.payment.renewal_date).to eq(Date.new(2027, 1, 24))
  end

  it "preserves earlier payments when recording a renewal" do
    described_class.call(relationship: rel, attrs: attrs)
    described_class.call(relationship: rel, attrs: attrs.merge(cycle_start_date: "2027-01-24", paid_on: "2027-01-24"))
    expect(rel.payments.reload.count).to eq(2)
    expect(rel.current_payment.cycle_start_date).to eq(Date.new(2027, 1, 24))
  end

  it "returns errors and saves nothing when invalid" do
    result = described_class.call(relationship: rel, attrs: attrs.merge(amount_paid: 999))
    expect(result).not_to be_success
    expect(result.errors.join).to match(/cannot exceed/)
    expect(CoachingPayment.count).to eq(0)
  end

  it "ignores unknown attributes" do
    result = described_class.call(relationship: rel, attrs: attrs.merge(coaching_relationship_id: 0, id: 99))
    expect(result.payment.coaching_relationship).to eq(rel)
  end
end
