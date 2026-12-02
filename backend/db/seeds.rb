# Seeds create nothing by default, so `db:seed` / `db:setup` never inserts dummy records.
#
# Optional local demo data (development only, never committed):
#   SEED_DEMO=1 bin/rails db:seed
demo = Rails.root.join("db/seeds/demo_data.rb")

if ENV["SEED_DEMO"] == "1" && Rails.env.development? && demo.exist?
  require demo
  DemoData.call
else
  puts "No seeds to run. For local demo data: SEED_DEMO=1 bin/rails db:seed (development only)."
end
