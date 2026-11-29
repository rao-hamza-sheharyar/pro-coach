require "rails_helper"

RSpec.describe MealSlot, type: :model do
  subject(:slot) do
    build(:meal_plan_template).meal_slots.build(title: "Breakfast", scheduled_time: "08:30", items_summary: "Oats", position: 0)
  end

  it { expect(slot).to be_valid }

  %i[title items_summary position].each do |attr|
    it "requires #{attr}" do
      slot[attr] = nil
      expect(slot).not_to be_valid
      expect(slot.errors[attr]).to be_present
    end
  end

  it "treats scheduled_time as optional" do
    slot.scheduled_time = nil
    expect(slot).to be_valid
    slot.scheduled_time = ""
    expect(slot).to be_valid
  end

  it "accepts valid HH:MM times" do
    %w[00:00 08:30 13:05 23:59].each do |t|
      slot.scheduled_time = t
      expect(slot).to be_valid, "expected #{t} to be valid"
    end
  end

  it "rejects invalid times" do
    %w[24:00 8:30 12:60 noon 08:30:00].each do |t|
      slot.scheduled_time = t
      expect(slot).not_to be_valid, "expected #{t} to be invalid"
    end
  end

  it "requires a meal plan template" do
    slot.meal_plan_template = nil
    expect(slot).not_to be_valid
  end
end
