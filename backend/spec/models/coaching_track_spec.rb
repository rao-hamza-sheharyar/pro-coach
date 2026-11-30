require "rails_helper"

RSpec.describe CoachingRelationship, "track and intake token" do
  it "defaults to general_fitness and generates a unique intake token" do
    a = create(:coaching_relationship)
    b = create(:coaching_relationship)
    expect(a.client_track).to eq("general_fitness")
    expect(a.intake_token).to be_present.and(satisfy { |t| t != b.intake_token })
    expect(a.intake_completed_at).to be_nil
  end

  it "requires a prep category for contest_prep" do
    rel = build(:coaching_relationship, client_track: "contest_prep")
    expect(rel).not_to be_valid
    expect(rel.errors[:prep_category]).to be_present
    rel.prep_category = "natural"
    expect(rel).to be_valid
  end

  it "rejects unknown tracks and categories" do
    expect(build(:coaching_relationship, client_track: "bulk")).not_to be_valid
    expect(build(:coaching_relationship, client_track: "contest_prep", prep_category: "other")).not_to be_valid
  end

  it "clears contest details when switched back to general_fitness" do
    rel = create(:coaching_relationship, client_track: "contest_prep", prep_category: "enhanced",
                                         contest_name: "Pro Show", show_date: Date.new(2027, 3, 1))
    rel.update!(client_track: "general_fitness")
    expect(rel.reload).to have_attributes(prep_category: nil, contest_name: nil, show_date: nil)
  end

  it "allows contest name and date to be cleared on a contest_prep client" do
    rel = create(:coaching_relationship, client_track: "contest_prep", prep_category: "natural",
                                         contest_name: "Show", show_date: Date.new(2027, 3, 1))
    rel.update!(contest_name: "", show_date: nil)
    expect(rel.reload).to have_attributes(contest_name: nil, show_date: nil, client_track: "contest_prep")
  end

  it "orders contest_prep first, soonest show date first, undated last" do
    t = create(:user, role: :trainer)
    gen = create(:coaching_relationship, trainer: t)
    tbd = create(:coaching_relationship, trainer: t, client_track: "contest_prep", prep_category: "natural")
    late = create(:coaching_relationship, trainer: t, client_track: "contest_prep", prep_category: "natural", show_date: Date.new(2027, 6, 1))
    soon = create(:coaching_relationship, trainer: t, client_track: "contest_prep", prep_category: "enhanced", show_date: Date.new(2027, 1, 1))
    expect(described_class.where(trainer: t).contest_prep_first.to_a).to eq([soon, late, tbd, gen])
  end

  it "picks the latest cycle as the current payment" do
    rel = create(:coaching_relationship)
    old = create(:coaching_payment, coaching_relationship: rel, cycle_start_date: Date.new(2026, 9, 1))
    recent = create(:coaching_payment, coaching_relationship: rel, cycle_start_date: Date.new(2026, 11, 1))
    expect(rel.reload.current_payment).to eq(recent)
    expect(rel.payments).to include(old)
  end
end
