require "rails_helper"
require Rails.root.join("db/seeds/demo_data")

RSpec.describe DemoData do
  let(:today) { Date.new(2026, 12, 1) }

  it "creates trainers, clients and billing in every state" do
    described_class.call(today: today)

    expect(User.trainer.where("email LIKE ?", "%@#{described_class::DOMAIN}").count).to eq(3)
    expect(User.client.where("email LIKE ?", "%@#{described_class::DOMAIN}").count).to eq(9)
    rels = CoachingRelationship.all
    expect(rels.where(client_track: "contest_prep", prep_category: "natural")).to exist
    expect(rels.where(client_track: "contest_prep", prep_category: "enhanced")).to exist
    expect(rels.where(client_track: "contest_prep", show_date: nil)).to exist
    expect(rels.where.not(show_date: nil)).to exist
    expect(rels.where(client_track: "general_fitness")).to exist
    expect(rels.where.not(intake_completed_at: nil)).to exist
    expect(rels.where(intake_completed_at: nil)).to exist
    expect(CoachingPayment.pluck(:status).uniq).to match_array(%w[paid partial pending])
    expect(CoachingInvoice.where.not(sent_at: nil)).to exist
    expect(CoachingInvoice.where(sent_at: nil)).to exist
    expect(ClientIntake.count).to eq(rels.where.not(intake_completed_at: nil).count)
  end

  it "is idempotent" do
    described_class.call(today: today)
    expect { described_class.call(today: today) }
      .not_to(change { [User.count, CoachingRelationship.count, CoachingPayment.count, CoachingInvoice.count, ClientIntake.count] })
  end

  it "fills in only what is missing" do
    described_class.call(today: today)
    CoachingPayment.joins(:coaching_relationship).where(coaching_relationships: { client_id: User.find_by(email: "ben.carter@#{described_class::DOMAIN}").id }).destroy_all
    expect { described_class.call(today: today) }.to change(CoachingPayment, :count).by(1)
  end

  it "produces a trainer view with overdue, due-soon and outstanding fees" do
    described_class.call(today: today)
    alex = User.find_by(email: "alex.rivera@#{described_class::DOMAIN}")
    result = Coaching::FeesOverview.call(trainer: alex, today: today)
    expect(result.summary).to include(outstanding_count: 2)
    expect(result.summary[:due_soon_count]).to be >= 1
    expect(Coaching::FeesOverview.call(trainer: alex, query: "maya", today: today).rows.size).to eq(1)
  end
end
