# Seeds are safe to run repeatedly. Demo data is for local inspection only.
require_relative "seeds/demo_data"

DemoData.call unless Rails.env.production?
