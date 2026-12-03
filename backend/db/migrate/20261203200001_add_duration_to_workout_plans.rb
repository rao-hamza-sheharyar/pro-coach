class AddDurationToWorkoutPlans < ActiveRecord::Migration[7.2]
  def change
    change_table :workout_plans, bulk: true do |t|
      t.string :duration_mode, null: false, default: "days"
      t.integer :duration_value, null: false, default: 1
      t.integer :days_per_week, null: false, default: 1
    end
    add_column :workout_days, :week_number, :integer, null: false, default: 1
    add_index :workout_days, %i[workout_plan_id week_number position], name: "index_workout_days_on_plan_week_position"
  end
end
