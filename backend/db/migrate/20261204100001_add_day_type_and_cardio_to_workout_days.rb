class AddDayTypeAndCardioToWorkoutDays < ActiveRecord::Migration[7.2]
  def change
    change_table :workout_days, bulk: true do |t|
      t.string :day_type, null: false, default: "workout"
      t.string :cardio_type
      t.integer :cardio_minutes
      t.text :cardio_notes
    end
  end
end
