require "rails_helper"

RSpec.describe CoachingPayment do
  it "auto-calculates renewal_date from start plus cycle weeks" do
    pay = create(:coaching_payment, cycle_start_date: Date.new(2026, 11, 1), cycle_weeks: 8)
    expect(pay.renewal_date).to eq(Date.new(2026, 12, 27))
  end

  it "keeps an explicitly supplied renewal_date" do
    pay = create(:coaching_payment, renewal_date: Date.new(2026, 12, 31))
    expect(pay.renewal_date).to eq(Date.new(2026, 12, 31))
  end

  it "defaults currency to GBP and upcases it" do
    expect(create(:coaching_payment).currency).to eq("GBP")
    expect(create(:coaching_payment, currency: "usd").currency).to eq("USD")
  end

  it "allows pending without a paid_on date but requires it otherwise" do
    expect(build(:coaching_payment, status: "pending", amount_paid: 0, paid_on: nil)).to be_valid
    expect(build(:coaching_payment, status: "paid", paid_on: nil)).not_to be_valid
  end

  it "validates status, amounts and cycle" do
    expect(build(:coaching_payment, status: "refunded")).not_to be_valid
    expect(build(:coaching_payment, total_amount: 100, amount_paid: 150)).not_to be_valid
    expect(build(:coaching_payment, total_amount: -1)).not_to be_valid
    expect(build(:coaching_payment, cycle_weeks: 0)).not_to be_valid
    expect(build(:coaching_payment, renewal_date: Date.new(2026, 10, 1))).not_to be_valid
  end
end
