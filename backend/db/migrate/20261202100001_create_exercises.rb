class CreateExercises < ActiveRecord::Migration[7.2]
  def change
    create_table :exercises do |t|
      t.string :external_id, null: false
      t.string :name, null: false
      t.string :body_part, null: false
      t.string :sub_part
      t.string :target_muscle
      t.string :equipment
      t.jsonb :secondary_muscles, null: false, default: []
      t.jsonb :instructions, null: false, default: []
      t.string :gif_url
      t.boolean :is_custom, null: false, default: false

      t.timestamps
    end
    add_index :exercises, :external_id, unique: true
    add_index :exercises, :body_part
    add_index :exercises, :sub_part
    add_index :exercises, :target_muscle
    add_index :exercises, :equipment
    add_index :exercises, :name
  end
end
