class CreateWorkoutTemplates < ActiveRecord::Migration[7.2]
  def change
    create_table :workout_templates do |t|
      t.references :trainer, null: false, foreign_key: { to_table: :users }
      t.string :name, null: false
      t.text :notes
      t.timestamps
    end
  end
end
