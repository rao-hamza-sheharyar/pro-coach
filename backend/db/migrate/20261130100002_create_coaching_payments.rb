class CreateCoachingPayments < ActiveRecord::Migration[7.2]
  def change
    create_table :coaching_payments do |t|
      t.references :coaching_relationship, null: false, foreign_key: { on_delete: :cascade }
      t.string :status, null: false, default: "pending"
      t.decimal :total_amount, precision: 10, scale: 2, null: false
      t.decimal :amount_paid, precision: 10, scale: 2, null: false, default: 0
      t.string :currency, null: false, default: "GBP"
      t.date :paid_on
      t.integer :cycle_weeks, null: false
      t.date :cycle_start_date, null: false
      t.date :renewal_date, null: false
      t.string :payment_method
      t.text :notes

      t.timestamps
    end
    add_index :coaching_payments, %i[coaching_relationship_id cycle_start_date]
  end
end
