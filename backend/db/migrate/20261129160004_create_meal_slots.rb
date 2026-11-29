class CreateMealSlots < ActiveRecord::Migration[7.2]
  def change
    create_table :meal_slots do |t|
      t.references :meal_plan_template, null: false, foreign_key: true
      t.string :title, null: false
      t.string :scheduled_time
      t.text :items_summary, null: false
      t.integer :position, null: false
      t.timestamps
    end
    add_index :meal_slots, %i[meal_plan_template_id position]
  end
end
