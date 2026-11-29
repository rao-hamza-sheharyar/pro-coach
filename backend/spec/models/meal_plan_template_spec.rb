require "rails_helper"

RSpec.describe MealPlanTemplate, type: :model do
  subject(:template) { build(:meal_plan_template) }

  it { expect(template).to be_valid }

  it "requires a name" do
    template.name = nil
    expect(template).not_to be_valid
  end

  it "requires a trainer" do
    template.trainer = nil
    expect(template).not_to be_valid
  end

  it "allows macros and calories to be omitted" do
    template.assign_attributes(daily_calories: nil, protein_g: nil, carbs_g: nil, fats_g: nil)
    expect(template).to be_valid
  end

  %i[daily_calories protein_g carbs_g fats_g].each do |attr|
    it "rejects negative or fractional #{attr}" do
      template[attr] = -1
      expect(template).not_to be_valid
      template[attr] = 1.5
      expect(template).not_to be_valid
    end
  end

  it "orders meal slots by position" do
    template.save!
    template.meal_slots.create!(title: "Dinner", items_summary: "x", position: 1)
    template.meal_slots.create!(title: "Breakfast", items_summary: "x", position: 0)
    expect(template.reload.meal_slots.map(&:title)).to eq(%w[Breakfast Dinner])
  end

  it "destroys its slots with it" do
    template.save!
    template.meal_slots.create!(title: "A", items_summary: "x", position: 0)
    expect { template.destroy }.to change(MealSlot, :count).by(-1)
  end
end
