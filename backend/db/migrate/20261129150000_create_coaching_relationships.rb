class CreateCoachingRelationships < ActiveRecord::Migration[7.2]
  def change
    create_table :coaching_relationships do |t|
      t.references :trainer, null: false, foreign_key: { to_table: :users }
      t.references :client, null: false, foreign_key: { to_table: :users }, index: { unique: true }
      t.integer :status, null: false, default: 0
      t.string :goal
      t.decimal :starting_weight_kg, precision: 5, scale: 2
      t.text :notes

      t.timestamps
    end
  end
end
