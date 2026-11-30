class CreatePhotoSchedules < ActiveRecord::Migration[7.2]
  def change
    create_table :photo_schedules do |t|
      t.references :trainer, null: false, foreign_key: { to_table: :users }
      t.references :client, null: false, foreign_key: { to_table: :users }, index: false
      t.date :scheduled_date, null: false
      t.string :label, default: "Progress check-in photos"
      t.timestamps
    end
    add_index :photo_schedules, %i[client_id scheduled_date], unique: true
  end
end
