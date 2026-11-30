class CreateClientIntakes < ActiveRecord::Migration[7.2]
  def change
    create_table :client_intakes do |t|
      t.references :coaching_relationship, null: false, foreign_key: { on_delete: :cascade }, index: { unique: true }
      t.string :wake_time
      t.string :sleep_time
      t.string :breakfast_time
      t.string :lunch_time
      t.string :dinner_time
      t.text :work_schedule
      t.string :preferred_workout_time
      t.integer :training_days_per_week
      t.integer :age
      t.string :sex
      t.decimal :height_cm, precision: 5, scale: 1
      t.decimal :weight_kg, precision: 5, scale: 1
      t.decimal :body_fat_percent, precision: 4, scale: 1
      t.string :primary_goal
      t.text :injuries_notes
      t.text :dietary_notes
      t.text :past_history_summary

      t.timestamps
    end
  end
end
