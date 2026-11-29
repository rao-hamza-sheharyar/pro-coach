class CreateUsers < ActiveRecord::Migration[7.2]
  def change
    create_table :users do |t|
      t.string :full_name, null: false
      t.string :email, null: false
      t.string :password_digest, null: false
      t.integer :role, null: false
      t.string :time_zone, null: false, default: "Europe/London"

      t.timestamps
    end
    add_index :users, :email, unique: true
  end
end
