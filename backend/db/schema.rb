# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[7.2].define(version: 2026_12_04_100001) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "plpgsql"

  create_table "client_intakes", force: :cascade do |t|
    t.bigint "coaching_relationship_id", null: false
    t.string "wake_time"
    t.string "sleep_time"
    t.string "breakfast_time"
    t.string "lunch_time"
    t.string "dinner_time"
    t.text "work_schedule"
    t.string "preferred_workout_time"
    t.integer "training_days_per_week"
    t.integer "age"
    t.string "sex"
    t.decimal "height_cm", precision: 5, scale: 1
    t.decimal "weight_kg", precision: 5, scale: 1
    t.decimal "body_fat_percent", precision: 4, scale: 1
    t.string "primary_goal"
    t.text "injuries_notes"
    t.text "dietary_notes"
    t.text "past_history_summary"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["coaching_relationship_id"], name: "index_client_intakes_on_coaching_relationship_id", unique: true
  end

  create_table "coaching_invoices", force: :cascade do |t|
    t.bigint "coaching_payment_id", null: false
    t.string "invoice_number", null: false
    t.string "share_token", null: false
    t.date "issued_on", null: false
    t.datetime "sent_at"
    t.string "sent_to"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["coaching_payment_id"], name: "index_coaching_invoices_on_coaching_payment_id", unique: true
    t.index ["invoice_number"], name: "index_coaching_invoices_on_invoice_number", unique: true
    t.index ["share_token"], name: "index_coaching_invoices_on_share_token", unique: true
  end

  create_table "coaching_payments", force: :cascade do |t|
    t.bigint "coaching_relationship_id", null: false
    t.string "status", default: "pending", null: false
    t.decimal "total_amount", precision: 10, scale: 2, null: false
    t.decimal "amount_paid", precision: 10, scale: 2, default: "0.0", null: false
    t.string "currency", default: "GBP", null: false
    t.date "paid_on"
    t.integer "cycle_weeks", null: false
    t.date "cycle_start_date", null: false
    t.date "renewal_date", null: false
    t.string "payment_method"
    t.text "notes"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["coaching_relationship_id", "cycle_start_date"], name: "idx_on_coaching_relationship_id_cycle_start_date_c29c67d8c7"
    t.index ["coaching_relationship_id"], name: "index_coaching_payments_on_coaching_relationship_id"
  end

  create_table "coaching_relationships", force: :cascade do |t|
    t.bigint "trainer_id", null: false
    t.bigint "client_id", null: false
    t.integer "status", default: 0, null: false
    t.string "goal"
    t.decimal "starting_weight_kg", precision: 5, scale: 2
    t.text "notes"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "client_track", default: "general_fitness", null: false
    t.string "prep_category"
    t.string "contest_name"
    t.date "show_date"
    t.string "intake_token", null: false
    t.datetime "intake_completed_at"
    t.index ["client_id"], name: "index_coaching_relationships_on_client_id", unique: true
    t.index ["intake_token"], name: "index_coaching_relationships_on_intake_token", unique: true
    t.index ["trainer_id", "client_track"], name: "index_coaching_relationships_on_trainer_id_and_client_track"
    t.index ["trainer_id"], name: "index_coaching_relationships_on_trainer_id"
  end

  create_table "exercises", force: :cascade do |t|
    t.string "external_id", null: false
    t.string "name", null: false
    t.string "body_part", null: false
    t.string "sub_part"
    t.string "target_muscle"
    t.string "equipment"
    t.jsonb "secondary_muscles", default: [], null: false
    t.jsonb "instructions", default: [], null: false
    t.string "gif_url"
    t.boolean "is_custom", default: false, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["body_part"], name: "index_exercises_on_body_part"
    t.index ["equipment"], name: "index_exercises_on_equipment"
    t.index ["external_id"], name: "index_exercises_on_external_id", unique: true
    t.index ["name"], name: "index_exercises_on_name"
    t.index ["sub_part"], name: "index_exercises_on_sub_part"
    t.index ["target_muscle"], name: "index_exercises_on_target_muscle"
  end

  create_table "meal_plan_templates", force: :cascade do |t|
    t.bigint "trainer_id", null: false
    t.string "name", null: false
    t.integer "daily_calories"
    t.integer "protein_g"
    t.integer "carbs_g"
    t.integer "fats_g"
    t.text "notes"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["trainer_id"], name: "index_meal_plan_templates_on_trainer_id"
  end

  create_table "meal_slots", force: :cascade do |t|
    t.bigint "meal_plan_template_id", null: false
    t.string "title", null: false
    t.string "scheduled_time"
    t.text "items_summary", null: false
    t.integer "position", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["meal_plan_template_id", "position"], name: "index_meal_slots_on_meal_plan_template_id_and_position"
    t.index ["meal_plan_template_id"], name: "index_meal_slots_on_meal_plan_template_id"
  end

  create_table "photo_schedules", force: :cascade do |t|
    t.bigint "trainer_id", null: false
    t.bigint "client_id", null: false
    t.date "scheduled_date", null: false
    t.string "label", default: "Progress check-in photos"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["client_id", "scheduled_date"], name: "index_photo_schedules_on_client_id_and_scheduled_date", unique: true
    t.index ["trainer_id"], name: "index_photo_schedules_on_trainer_id"
  end

  create_table "scheduled_meal_plans", force: :cascade do |t|
    t.bigint "trainer_id", null: false
    t.bigint "client_id", null: false
    t.bigint "meal_plan_template_id", null: false
    t.date "scheduled_date", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["client_id", "scheduled_date"], name: "index_scheduled_meal_plans_on_client_id_and_scheduled_date", unique: true
    t.index ["meal_plan_template_id"], name: "index_scheduled_meal_plans_on_meal_plan_template_id"
    t.index ["trainer_id"], name: "index_scheduled_meal_plans_on_trainer_id"
  end

  create_table "scheduled_workouts", force: :cascade do |t|
    t.bigint "trainer_id", null: false
    t.bigint "client_id", null: false
    t.bigint "workout_template_id", null: false
    t.date "scheduled_date", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["client_id", "scheduled_date"], name: "index_scheduled_workouts_on_client_id_and_scheduled_date", unique: true
    t.index ["trainer_id"], name: "index_scheduled_workouts_on_trainer_id"
    t.index ["workout_template_id"], name: "index_scheduled_workouts_on_workout_template_id"
  end

  create_table "users", force: :cascade do |t|
    t.string "full_name", null: false
    t.string "email", null: false
    t.string "password_digest", null: false
    t.integer "role", null: false
    t.string "time_zone", default: "Europe/London", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["email"], name: "index_users_on_email", unique: true
  end

  create_table "workout_day_exercises", force: :cascade do |t|
    t.bigint "workout_day_id", null: false
    t.bigint "exercise_id", null: false
    t.integer "position", null: false
    t.integer "sets", default: 3, null: false
    t.string "reps", default: "10", null: false
    t.integer "rest_seconds"
    t.text "notes"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["exercise_id"], name: "index_workout_day_exercises_on_exercise_id"
    t.index ["workout_day_id", "position"], name: "index_workout_day_exercises_on_workout_day_id_and_position"
    t.index ["workout_day_id"], name: "index_workout_day_exercises_on_workout_day_id"
  end

  create_table "workout_days", force: :cascade do |t|
    t.bigint "workout_plan_id", null: false
    t.string "title", null: false
    t.integer "position", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "week_number", default: 1, null: false
    t.string "day_type", default: "workout", null: false
    t.string "cardio_type"
    t.integer "cardio_minutes"
    t.text "cardio_notes"
    t.index ["workout_plan_id", "position"], name: "index_workout_days_on_workout_plan_id_and_position"
    t.index ["workout_plan_id", "week_number", "position"], name: "index_workout_days_on_plan_week_position"
    t.index ["workout_plan_id"], name: "index_workout_days_on_workout_plan_id"
  end

  create_table "workout_exercises", force: :cascade do |t|
    t.bigint "workout_template_id", null: false
    t.string "name", null: false
    t.integer "sets", null: false
    t.string "reps", null: false
    t.integer "rest_seconds"
    t.string "target_notes"
    t.integer "position", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["workout_template_id", "position"], name: "index_workout_exercises_on_workout_template_id_and_position"
    t.index ["workout_template_id"], name: "index_workout_exercises_on_workout_template_id"
  end

  create_table "workout_plans", force: :cascade do |t|
    t.bigint "client_id", null: false
    t.string "name", null: false
    t.text "notes"
    t.boolean "active", default: true, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "duration_mode", default: "days", null: false
    t.integer "duration_value", default: 1, null: false
    t.integer "days_per_week", default: 1, null: false
    t.index ["client_id"], name: "index_workout_plans_on_client_id"
    t.index ["client_id"], name: "index_workout_plans_one_active_per_client", unique: true, where: "active"
  end

  create_table "workout_templates", force: :cascade do |t|
    t.bigint "trainer_id", null: false
    t.string "name", null: false
    t.text "notes"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["trainer_id"], name: "index_workout_templates_on_trainer_id"
  end

  add_foreign_key "client_intakes", "coaching_relationships", on_delete: :cascade
  add_foreign_key "coaching_invoices", "coaching_payments", on_delete: :cascade
  add_foreign_key "coaching_payments", "coaching_relationships", on_delete: :cascade
  add_foreign_key "coaching_relationships", "users", column: "client_id"
  add_foreign_key "coaching_relationships", "users", column: "trainer_id"
  add_foreign_key "meal_plan_templates", "users", column: "trainer_id"
  add_foreign_key "meal_slots", "meal_plan_templates"
  add_foreign_key "photo_schedules", "users", column: "client_id"
  add_foreign_key "photo_schedules", "users", column: "trainer_id"
  add_foreign_key "scheduled_meal_plans", "meal_plan_templates", on_delete: :cascade
  add_foreign_key "scheduled_meal_plans", "users", column: "client_id"
  add_foreign_key "scheduled_meal_plans", "users", column: "trainer_id"
  add_foreign_key "scheduled_workouts", "users", column: "client_id"
  add_foreign_key "scheduled_workouts", "users", column: "trainer_id"
  add_foreign_key "scheduled_workouts", "workout_templates", on_delete: :cascade
  add_foreign_key "workout_day_exercises", "exercises"
  add_foreign_key "workout_day_exercises", "workout_days", on_delete: :cascade
  add_foreign_key "workout_days", "workout_plans", on_delete: :cascade
  add_foreign_key "workout_exercises", "workout_templates"
  add_foreign_key "workout_plans", "users", column: "client_id", on_delete: :cascade
  add_foreign_key "workout_templates", "users", column: "trainer_id"
end
