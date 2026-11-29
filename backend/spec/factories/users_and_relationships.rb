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
