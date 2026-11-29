require "rails_helper"

RSpec.describe CoachingRelationship, type: :model do
  subject(:rel) { build(:coaching_relationship) }

  it { expect(rel).to be_valid }

  it "defaults status to active" do
    expect(CoachingRelationship.new.status).to eq("active")
  end

  describe "status enum" do
    it "maps active/paused/archived to 0/1/2" do
      expect(CoachingRelationship.statuses).to eq("active" => 0, "paused" => 1, "archived" => 2)
    end

    it "rejects an invalid status via validation" do
      rel.status = "bogus"
      expect(rel).not_to be_valid
      expect(rel.errors[:status]).to be_present
    end
  end

  describe "client uniqueness" do
    it "allows only one relationship per client" do
      existing = create(:coaching_relationship)
      dup = build(:coaching_relationship, client: existing.client)
      expect(dup).not_to be_valid
      expect(dup.errors[:client_id]).to include("has already been taken")
    end

    it "is enforced by a unique database index" do
      existing = create(:coaching_relationship)
      dup = build(:coaching_relationship, client: existing.client)
      expect { dup.save!(validate: false) }.to raise_error(ActiveRecord::RecordNotUnique)
    end

    it "lets one trainer have many clients" do
      trainer = create(:user, role: :trainer)
      create(:coaching_relationship, trainer: trainer)
      expect(build(:coaching_relationship, trainer: trainer)).to be_valid
    end
  end

  describe "role checks" do
    it "requires the trainer to have the trainer role" do
      rel.trainer = create(:user, role: :client)
      expect(rel).not_to be_valid
      expect(rel.errors[:trainer]).to include("must have the trainer role")
    end

    it "requires the client to have the client role" do
      rel.client = create(:user, role: :trainer)
      expect(rel).not_to be_valid
      expect(rel.errors[:client]).to include("must have the client role")
    end
  end

  describe "associations" do
    it "requires a trainer and a client" do
      rel.trainer = nil
      rel.client = nil
      expect(rel).not_to be_valid
      expect(rel.errors[:trainer]).to be_present
      expect(rel.errors[:client]).to be_present
    end
  end

  describe "starting_weight_kg" do
    it "is optional" do
      rel.starting_weight_kg = nil
      expect(rel).to be_valid
    end

    it "must be positive" do
      rel.starting_weight_kg = 0
      expect(rel).not_to be_valid
    end

    it "must be under 1000" do
      rel.starting_weight_kg = 1000
      expect(rel).not_to be_valid
    end
  end
end
