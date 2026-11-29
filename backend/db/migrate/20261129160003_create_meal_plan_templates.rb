class CreateMealPlanTemplates < ActiveRecord::Migration[7.2]
  def change
    create_table :meal_plan_templates do |t|
      t.references :trainer, null: false, foreign_key: { to_table: :users }
      t.string :name, null: false
      t.integer :daily_calories
      t.integer :protein_g
      t.integer :carbs_g
      t.integer :fats_g
      t.text :notes
      t.timestamps
    end
  end
end
