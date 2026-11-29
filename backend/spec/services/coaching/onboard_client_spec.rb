require "rails_helper"

RSpec.describe Coaching::OnboardClient do
  let!(:trainer) { create(:user, role: :trainer, time_zone: "America/New_York") }
  let(:base) { { trainer: trainer, full_name: "Bob Client", email: "Bob@Example.com" } }

  describe "success" do
    subject(:result) { described_class.call(**base, goal: "Run 5k", starting_weight_kg: 82.5, notes: "n") }

    it "creates a client user and a relationship" do
      expect { result }.to change(User, :count).by(1).and change(CoachingRelationship, :count).by(1)
      expect(result).to be_success
      expect(result.client).to be_persisted.and be_client
      expect(result.client.email).to eq("bob@example.com")
      expect(result.relationship).to have_attributes(
        trainer: trainer, client: result.client, status: "active", goal: "Run 5k", notes: "n"
      )
      expect(result.relationship.starting_weight_kg.to_f).to eq(82.5)
    end

    it "inherits the trainer's time zone by default" do
      expect(result.client.time_zone).to eq("America/New_York")
    end

    it "uses an overriding time zone" do
      r = described_class.call(**base, time_zone: "Asia/Tokyo")
      expect(r.client.time_zone).to eq("Asia/Tokyo")
    end

    it "generates a 12-character alphanumeric temp password that authenticates" do
      expect(result.temp_password).to match(/\A[A-Za-z0-9]{12}\z/)
      expect(result.client.authenticate(result.temp_password)).to be_truthy
    end

    it "generates different passwords each time" do
      a = described_class.call(**base).temp_password
      b = described_class.call(**base.merge(email: "other@example.com")).temp_password
      expect(a).not_to eq(b)
    end

    it "uses a custom password when given" do
      r = described_class.call(**base, password: "CustomPass99")
      expect(r.temp_password).to eq("CustomPass99")
      expect(r.client.authenticate("CustomPass99")).to be_truthy
    end
  end

  describe "failure" do
    it "returns errors and creates nothing for an invalid user" do
      result = nil
      expect { result = described_class.call(**base, email: "bad") }
        .not_to change { [User.count, CoachingRelationship.count] }
      expect(result).not_to be_success
      expect(result.errors).to include(a_string_matching(/email/i))
      expect(result.temp_password).to be_nil
    end

    it "rejects a duplicate email" do
      create(:user, email: "bob@example.com")
      result = described_class.call(**base)
      expect(result).not_to be_success
      expect(result.errors).to include(a_string_matching(/email.*taken/i))
    end

    it "rolls back the user when the relationship is invalid" do
      result = nil
      expect { result = described_class.call(**base, starting_weight_kg: -5) }
        .not_to change { [User.count, CoachingRelationship.count] }
      expect(result).not_to be_success
      expect(result.errors).to include(a_string_matching(/starting weight/i))
      expect(User.find_by(email: "bob@example.com")).to be_nil
    end

    it "rolls back the user if saving the relationship raises" do
      allow_any_instance_of(CoachingRelationship).to receive(:save!).and_raise(ActiveRecord::RecordInvalid.new(CoachingRelationship.new))
      expect { described_class.call(**base) }.not_to change(User, :count)
    end
  end
end
