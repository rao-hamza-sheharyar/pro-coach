require "rails_helper"

RSpec.describe User, type: :model do
  subject(:user) { build(:user) }

  it { expect(user).to be_valid }

  describe "validations" do
    it "requires a full name" do
      user.full_name = ""
      expect(user).not_to be_valid
      expect(user.errors[:full_name]).to be_present
    end

    it "requires an email" do
      user.email = ""
      expect(user).not_to be_valid
    end

    it "rejects a malformed email" do
      user.email = "not-an-email"
      expect(user).not_to be_valid
    end

    it "requires a unique email, case-insensitively" do
      create(:user, email: "dup@example.com")
      user.email = "DUP@Example.com"
      expect(user).not_to be_valid
      expect(user.errors[:email]).to include("has already been taken")
    end

    it "downcases and strips the email before validation" do
      user.email = "  Mixed@Example.COM "
      user.valid?
      expect(user.email).to eq("mixed@example.com")
    end

    it "requires a role" do
      user.role = nil
      expect(user).not_to be_valid
    end

    it "requires a password of at least 8 characters on create" do
      user.password = "short"
      expect(user).not_to be_valid
      expect(user.errors[:password]).to be_present
    end
  end

  describe "role enum" do
    it "maps trainer to 0 and client to 1" do
      expect(User.roles).to eq("trainer" => 0, "client" => 1)
    end

    it "provides predicate methods" do
      expect(build(:user, role: :trainer)).to be_trainer
      expect(build(:user, role: :client)).to be_client
    end

    it "raises for an unknown role" do
      expect { user.role = "admin" }.to raise_error(ArgumentError)
    end
  end

  describe "time_zone" do
    it "defaults to Europe/London" do
      expect(User.new.time_zone).to eq("Europe/London")
    end

    it "accepts valid zones" do
      user.time_zone = "America/New_York"
      expect(user).to be_valid
    end

    it "rejects an invalid zone" do
      user.time_zone = "Mars/Olympus"
      expect(user).not_to be_valid
      expect(user.errors[:time_zone]).to include("is not a valid time zone")
    end

    it "rejects a blank zone" do
      user.time_zone = ""
      expect(user).not_to be_valid
    end
  end

  describe "has_secure_password" do
    it "stores a digest, not the plain password" do
      user.save!
      expect(user.password_digest).to be_present
      expect(user.password_digest).not_to eq("password123")
    end

    it "authenticates with the right password only" do
      user.save!
      expect(user.authenticate("password123")).to eq(user)
      expect(user.authenticate("wrong")).to be(false)
    end
  end

  describe "#as_json_public" do
    it "excludes the password digest" do
      user.save!
      expect(user.as_json_public.keys).to contain_exactly(:id, :full_name, :email, :role, :time_zone)
    end
  end

  it "enforces email uniqueness at the database level" do
    create(:user, email: "a@example.com")
    dup = build(:user, email: "a@example.com")
    expect { dup.save!(validate: false) }.to raise_error(ActiveRecord::RecordNotUnique)
  end
end
