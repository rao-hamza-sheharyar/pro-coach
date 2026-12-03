class CreateClientWorkoutPlans < ActiveRecord::Migration[7.2]
  def change
    create_table :workout_plans do |t|
      t.references :client, null: false, foreign_key: { to_table: :users, on_delete: :cascade }
      t.string :name, null: false
      t.text :notes
      t.boolean :active, null: false, default: true
      t.timestamps
    end
    add_index :workout_plans, :client_id, unique: true, where: "active", name: "index_workout_plans_one_active_per_client"

    create_table :workout_days do |t|
      t.references :workout_plan, null: false, foreign_key: { on_delete: :cascade }
      t.string :title, null: false
      t.integer :position, null: false
      t.timestamps
    end
    add_index :workout_days, %i[workout_plan_id position]

    # Named workout_day_exercises because workout_exercises already holds template rows.
    create_table :workout_day_exercises do |t|
      t.references :workout_day, null: false, foreign_key: { on_delete: :cascade }
      t.references :exercise, null: false, foreign_key: true
      t.integer :position, null: false
      t.integer :sets, null: false, default: 3
      t.string :reps, null: false, default: "10"
      t.integer :rest_seconds
      t.text :notes
      t.timestamps
    end
    add_index :workout_day_exercises, %i[workout_day_id position]
  end
end
