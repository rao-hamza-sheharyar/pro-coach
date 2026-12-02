require "rails_helper"

RSpec.describe Coaching::FeesOverview do
  let(:today) { Date.new(2026, 12, 1) }
  let!(:trainer) { create(:user, role: :trainer) }
  let!(:a) { create(:coaching_relationship, trainer: trainer) }
  let!(:b) { create(:coaching_relationship, trainer: trainer) }

  before do
    create(:coaching_payment, coaching_relationship: a, cycle_start_date: Date.new(2026, 10, 1), cycle_weeks: 4, total_amount: 300, amount_paid: 300)
    create(:coaching_payment, coaching_relationship: a, cycle_start_date: Date.new(2026, 11, 5), cycle_weeks: 4, total_amount: 300, amount_paid: 300)
    create(:coaching_payment, coaching_relationship: b, cycle_start_date: Date.new(2026, 11, 20), cycle_weeks: 8, status: "partial", total_amount: 400, amount_paid: 150)
    create(:coaching_payment, coaching_relationship: create(:coaching_relationship, trainer: create(:user, role: :trainer)))
  end

  subject(:result) { described_class.call(trainer: trainer, today: today) }

  it "totals only this trainer's GBP cycles" do
    expect(result.summary).to include(currency: "GBP", collected: 750.0, outstanding: 250.0, outstanding_count: 1)
    expect(result.rows.size).to eq(3)
  end

  it "flags only the latest cycle per client as due soon (renewal within 7 days or overdue)" do
    # a's latest cycle renews 3 Dec; its older cycle (renewed 29 Oct) is history, not due.
    expect(result.summary).to include(due_soon: 300.0, due_soon_count: 1)
    expect(result.counts).to eq(all: 3, paid: 2, partial: 1, pending: 0, due_soon: 1)
  end

  it "filters rows by status" do
    expect(described_class.call(trainer: trainer, status: "partial", today: today).rows.map { |r| r.payment.status }).to eq(%w[partial])
    expect(described_class.call(trainer: trainer, status: "due_soon", today: today).rows.size).to eq(1)
    expect(described_class.call(trainer: trainer, status: "bogus", today: today).rows.size).to eq(3)
  end

  it "excludes non-GBP cycles from totals but still lists them" do
    create(:coaching_payment, coaching_relationship: b, currency: "USD", cycle_start_date: Date.new(2026, 11, 25), total_amount: 999, amount_paid: 999)
    expect(result.summary[:collected]).to eq(750.0)
    expect(result.rows.size).to eq(4)
  end
end

RSpec.describe Coaching::FeesOverview, "search" do
  let(:today) { Date.new(2026, 12, 1) }
  let!(:trainer) { create(:user, role: :trainer) }
  let!(:maya) { create(:coaching_relationship, trainer: trainer, client: create(:user, role: :client, full_name: "Maya Collins", email: "maya@demo.test")) }
  let!(:tom) { create(:coaching_relationship, trainer: trainer, client: create(:user, role: :client, full_name: "Tom Hughes", email: "tom.h@example.com")) }

  before do
    create(:coaching_payment, coaching_relationship: maya, total_amount: 300, amount_paid: 300)
    create(:coaching_payment, coaching_relationship: tom, status: "pending", total_amount: 100, amount_paid: 0, paid_on: nil)
  end

  def run(query, status: nil) = described_class.call(trainer: trainer, query: query, status: status, today: today)

  it "matches name or email, case-insensitively, as a substring" do
    expect(run("MAYA").rows.map { |r| r.payment.coaching_relationship }).to eq([maya])
    expect(run("example.com").rows.map { |r| r.payment.coaching_relationship }).to eq([tom])
    expect(run("hug").rows.size).to eq(1)
    expect(run("  ").rows.size).to eq(2)
    expect(run("nobody").rows).to eq([])
  end

  it "narrows counts but leaves the summary as overall totals" do
    result = run("tom")
    expect(result.counts).to include(all: 1, pending: 1, paid: 0)
    expect(result.summary).to include(collected: 300.0, outstanding: 100.0)
  end

  it "combines with the status filter" do
    expect(run("maya", status: "pending").rows).to eq([])
    expect(run("tom", status: "pending").rows.size).to eq(1)
  end
end
