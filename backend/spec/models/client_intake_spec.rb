require "rails_helper"

RSpec.describe ClientIntake do
  let(:rel) { create(:coaching_relationship) }
  let(:valid) do
    { coaching_relationship: rel, age: 30, sex: "female", height_cm: 170, weight_kg: 65.5,
      primary_goal: "Tone up", training_days_per_week: 4, wake_time: "06:30" }
  end

  it "is valid with the required fields" do
    expect(described_class.new(valid)).to be_valid
  end

  it "requires core fields" do
    %i[age sex height_cm weight_kg primary_goal training_days_per_week].each do |f|
      expect(described_class.new(valid.merge(f => nil))).not_to be_valid, "expected #{f} to be required"
    end
  end

  it "validates ranges, sex and time format" do
    expect(described_class.new(valid.merge(age: 5))).not_to be_valid
    expect(described_class.new(valid.merge(sex: "x"))).not_to be_valid
    expect(described_class.new(valid.merge(training_days_per_week: 8))).not_to be_valid
    expect(described_class.new(valid.merge(wake_time: "25:00"))).not_to be_valid
    expect(described_class.new(valid.merge(body_fat_percent: 90))).not_to be_valid
    expect(described_class.new(valid.merge(body_fat_percent: nil))).to be_valid
  end

  it "allows only one intake per relationship" do
    described_class.create!(valid)
    expect { described_class.new(valid).save!(validate: false) }.to raise_error(ActiveRecord::RecordNotUnique)
  end
end
