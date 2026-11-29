class CreateWorkoutExercises < ActiveRecord::Migration[7.2]
  def change
    create_table :workout_exercises do |t|
      t.references :workout_template, null: false, foreign_key: true
      t.string :name, null: false
      t.integer :sets, null: false
      t.string :reps, null: false
      t.integer :rest_seconds
      t.string :target_notes
      t.integer :position, null: false
      t.timestamps
    end
    add_index :workout_exercises, %i[workout_template_id position]
  end
end
