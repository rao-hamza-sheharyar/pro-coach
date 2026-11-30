FactoryBot.define do
  factory :user do
    full_name { "Jane Trainer" }
    sequence(:email) { |n| "user#{n}@example.com" }
    password { "password123" }
    role { :trainer }
    time_zone { "Europe/London" }
  end
end

FactoryBot.define do
  factory :coaching_relationship do
    association :trainer, factory: :user, role: :trainer
    association :client, factory: :user, role: :client
    goal { "Lose 5kg" }
    starting_weight_kg { 80.5 }
  end
end

FactoryBot.define do
  factory :workout_template do
    association :trainer, factory: :user, role: :trainer
    name { "Push Day" }
    notes { "Warm up first" }
  end

  factory :meal_plan_template do
    association :trainer, factory: :user, role: :trainer
    name { "Cutting 2000" }
    daily_calories { 2000 }
    protein_g { 150 }
  end
end

FactoryBot.define do
  factory :coaching_payment do
    association :coaching_relationship
    status { "paid" }
    total_amount { 300 }
    amount_paid { 300 }
    paid_on { Date.new(2026, 11, 1) }
    cycle_weeks { 4 }
    cycle_start_date { Date.new(2026, 11, 1) }
  end
end
