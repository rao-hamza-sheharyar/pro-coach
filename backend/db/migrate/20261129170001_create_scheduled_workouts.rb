class CreateScheduledWorkouts < ActiveRecord::Migration[7.2]
  def change
    create_table :scheduled_workouts do |t|
      t.references :trainer, null: false, foreign_key: { to_table: :users }
      t.references :client, null: false, foreign_key: { to_table: :users }, index: false
      t.references :workout_template, null: false, foreign_key: { on_delete: :cascade }
      t.date :scheduled_date, null: false
      t.timestamps
    end
    add_index :scheduled_workouts, %i[client_id scheduled_date], unique: true
  end
end
