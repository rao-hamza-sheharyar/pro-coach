# Demo data for inspecting the UI: 3 trainers, 9 clients across every track/intake/fee state.
# Idempotent: records are looked up by email and only created or filled in when missing,
# so running it repeatedly never duplicates anything. Dates are relative to today so the
# "weeks out", "due soon" and "overdue" states stay realistic.
#
#   bin/rails db:seed            # development
#   bin/rails runner 'DemoData.call'
#
# Every demo account uses the password below.
module DemoData
  PASSWORD = "password123".freeze
  DOMAIN = "demo.procoach.test".freeze

  TRAINERS = [
    { key: :alex, name: "Alex Rivera", zone: "Europe/London" },
    { key: :sam, name: "Sam Patel", zone: "America/New_York" },
    { key: :jordan, name: "Jordan Lee", zone: "Australia/Sydney" }
  ].freeze

  # payments: oldest first. start is days relative to today.
  CLIENTS = [
    { trainer: :alex, name: "Maya Collins", track: "contest_prep", category: "natural", contest: "Pro Natural Classic", show_in_days: 63,
      goal: "Step on stage conditioned and full", weight: 64.2, intake: :full,
      payments: [{ status: "paid", total: 480, paid: 480, weeks: 8, start: -42, invoice: :sent }] },
    { trainer: :alex, name: "Jordan Blake", track: "contest_prep", category: "enhanced", contest: nil, show_in_days: nil,
      goal: "Add size ahead of a first show", weight: 92.5, intake: nil,
      payments: [{ status: "partial", total: 600, paid: 250, weeks: 12, start: -20, invoice: :generated }] },
    { trainer: :alex, name: "Priya Nair", track: "general_fitness", goal: "Lose 6 kg and build strength", weight: 71.0, intake: :full,
      payments: [{ status: "paid", total: 240, paid: 240, weeks: 4, start: -25, invoice: :sent }] },
    { trainer: :alex, name: "Tom Hughes", track: "general_fitness", goal: "Get back into regular training", weight: 88.4, intake: nil, status: :paused,
      payments: [{ status: "paid", total: 180, paid: 180, weeks: 4, start: -63 },
                 { status: "pending", total: 180, paid: 0, weeks: 4, start: -35, invoice: :generated }] },
    { trainer: :sam, name: "Elena Rossi", track: "contest_prep", category: "enhanced", contest: "Arnold Amateur", show_in_days: 140,
      goal: "Qualify for the pro card", weight: 58.9, intake: :full,
      payments: [{ status: "paid", total: 900, paid: 900, weeks: 12, start: -10, invoice: :sent }] },
    { trainer: :sam, name: "Marcus Webb", track: "general_fitness", goal: "Run a half marathon", weight: 79.3, intake: nil,
      payments: [{ status: "partial", total: 300, paid: 100, weeks: 8, start: -50, invoice: :generated }] },
    { trainer: :sam, name: "Chloe Tan", track: "contest_prep", category: "natural", contest: "City Bikini Open", show_in_days: 35,
      goal: "Peak week on point", weight: 55.1, intake: :full,
      payments: [{ status: "pending", total: 420, paid: 0, weeks: 8, start: -2 }] },
    { trainer: :jordan, name: "Ben Carter", track: "general_fitness", goal: "Build a home gym routine", weight: 84.0, intake: :full,
      payments: [{ status: "paid", total: 200, paid: 200, weeks: 4, start: -3, invoice: :sent }] },
    { trainer: :jordan, name: "Aisha Khan", track: "contest_prep", category: "natural", contest: nil, show_in_days: nil,
      goal: "Thinking about a first show", weight: 60.7, intake: nil, payments: [] }
  ].freeze

  INTAKES = [
    { age: 29, sex: "female", height_cm: 168, body_fat_percent: 18.5, training_days_per_week: 5, preferred_workout_time: "17:30 – 19:00",
      wake_time: "06:15", breakfast_time: "07:00", lunch_time: "12:30", dinner_time: "19:45", sleep_time: "22:30",
      work_schedule: "Hospital nurse, rotating 12-hour shifts (3 on / 4 off).",
      injuries_notes: "Left shoulder impingement (2024), cleared by physio. Avoid behind-neck pressing.",
      dietary_notes: "Lactose intolerant. No shellfish.",
      past_history_summary: "Trained for 6 years and competed once in 2025 (natural, 4th). Prior prep ran 16 weeks; energy dipped in the final month." },
    { age: 34, sex: "male", height_cm: 181, body_fat_percent: 14.0, training_days_per_week: 4, preferred_workout_time: "Early morning",
      wake_time: "05:30", breakfast_time: "06:15", lunch_time: "13:00", dinner_time: "19:00", sleep_time: "22:00",
      work_schedule: "Office job, 9–5, desk based. Commutes by bike.", injuries_notes: nil,
      dietary_notes: "Vegetarian, eats eggs and dairy.",
      past_history_summary: "Lifts three to four times a week for 8 years. Has followed a flexible-dieting plan before and tracks macros." },
    { age: 41, sex: "other", height_cm: 175, body_fat_percent: nil, training_days_per_week: 3, preferred_workout_time: "Lunchtime",
      wake_time: "07:00", breakfast_time: "07:45", lunch_time: "12:15", dinner_time: "18:30", sleep_time: "23:00",
      work_schedule: "Teacher, term-time only. Evenings are marking.", injuries_notes: "Lower back stiffness after long sitting.",
      dietary_notes: nil, past_history_summary: "Mostly running and yoga. New to structured strength training." }
  ].freeze

  def self.call(today: Date.current)
    created = Hash.new(0)
    trainers = TRAINERS.to_h { |t| [t[:key], find_or_create_user(t[:name], "#{t[:name].split.join('.').downcase}@#{DOMAIN}", :trainer, t[:zone], created)] }

    CLIENTS.each_with_index do |c, index|
      trainer = trainers.fetch(c[:trainer])
      client = find_or_create_user(c[:name], "#{c[:name].split.join('.').downcase}@#{DOMAIN}", :client, trainer.time_zone, created)
      rel = relationship_for(trainer, client, c, today, created)
      seed_intake(rel, INTAKES[index % INTAKES.size].merge(weight_kg: c[:weight], primary_goal: c[:goal]), created) if c[:intake]
      seed_payments(rel, c[:payments], today, created)
    end
    report(created)
    created
  end

  def self.find_or_create_user(name, email, role, zone, created)
    User.find_by(email: email) || User.create!(full_name: name, email: email, password: PASSWORD, role: role, time_zone: zone).tap { created[role] += 1 }
  end

  def self.relationship_for(trainer, client, spec, today, created)
    existing = CoachingRelationship.find_by(client: client)
    return existing if existing

    created[:relationships] += 1
    CoachingRelationship.create!(
      trainer: trainer, client: client, goal: spec[:goal], starting_weight_kg: spec[:weight], status: spec[:status] || :active,
      client_track: spec[:track], prep_category: spec[:category], contest_name: spec[:contest],
      show_date: spec[:show_in_days] && today + spec[:show_in_days]
    )
  end

  def self.seed_intake(rel, attrs, created)
    return if rel.intake_completed_at

    result = Coaching::SubmitIntake.call(token: rel.intake_token, attrs: attrs)
    raise "Demo intake invalid for #{rel.client.full_name}: #{result.errors.to_sentence}" unless result.success?

    created[:intakes] += 1
  end

  def self.seed_payments(rel, specs, today, created)
    return if rel.payments.exists?

    specs.each do |s|
      start = today + s[:start]
      result = Coaching::RecordPayment.call(
        relationship: rel,
        attrs: { status: s[:status], total_amount: s[:total], amount_paid: s[:paid], cycle_weeks: s[:weeks], cycle_start_date: start,
                 paid_on: s[:status] == "pending" ? nil : start, payment_method: s[:status] == "pending" ? nil : "Bank transfer" }
      )
      raise "Demo payment invalid for #{rel.client.full_name}: #{result.errors.to_sentence}" unless result.success?

      created[:payments] += 1
      next unless s[:invoice]

      invoice = Coaching::GenerateInvoice.call(payment: result.payment, issued_on: start).invoice
      invoice.update!(sent_at: start.in_time_zone, sent_to: rel.client.email) if s[:invoice] == :sent
      created[:invoices] += 1
    end
  end

  def self.report(created)
    return if Rails.env.test?

    puts created.empty? ? "Demo data already present, nothing to add." : "Demo data added: #{created.map { |k, v| "#{v} #{k}" }.join(', ')}."
    puts "Log in with any @#{DOMAIN} account (e.g. #{TRAINERS.first[:name].split.join('.').downcase}@#{DOMAIN}) and password #{PASSWORD}."
  end
end
