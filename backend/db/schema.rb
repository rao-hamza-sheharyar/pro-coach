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

ActiveRecord::Schema[7.2].define(version: 2026_11_29_160004) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "plpgsql"

  create_table "coaching_relationships", force: :cascade do |t|
    t.bigint "trainer_id", null: false
    t.bigint "client_id", null: false
    t.integer "status", default: 0, null: false
    t.string "goal"
    t.decimal "starting_weight_kg", precision: 5, scale: 2
    t.text "notes"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["client_id"], name: "index_coaching_relationships_on_client_id", unique: true
    t.index ["trainer_id"], name: "index_coaching_relationships_on_trainer_id"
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

  create_table "workout_templates", force: :cascade do |t|
    t.bigint "trainer_id", null: false
    t.string "name", null: false
    t.text "notes"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["trainer_id"], name: "index_workout_templates_on_trainer_id"
  end

  add_foreign_key "coaching_relationships", "users", column: "client_id"
  add_foreign_key "coaching_relationships", "users", column: "trainer_id"
  add_foreign_key "meal_plan_templates", "users", column: "trainer_id"
  add_foreign_key "meal_slots", "meal_plan_templates"
  add_foreign_key "workout_exercises", "workout_templates"
  add_foreign_key "workout_templates", "users", column: "trainer_id"
end
