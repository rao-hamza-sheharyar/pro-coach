FactoryBot.define do
  factory :user do
    full_name { "Jane Trainer" }
    sequence(:email) { |n| "user#{n}@example.com" }
    password { "password123" }
    role { :trainer }
    time_zone { "Europe/London" }
  end
end
