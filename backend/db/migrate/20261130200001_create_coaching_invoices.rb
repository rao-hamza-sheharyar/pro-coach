class CreateCoachingInvoices < ActiveRecord::Migration[7.2]
  def change
    create_table :coaching_invoices do |t|
      t.references :coaching_payment, null: false, foreign_key: { on_delete: :cascade }, index: { unique: true }
      t.string :invoice_number, null: false
      t.string :share_token, null: false
      t.date :issued_on, null: false
      t.datetime :sent_at
      t.string :sent_to

      t.timestamps
    end
    add_index :coaching_invoices, :invoice_number, unique: true
    add_index :coaching_invoices, :share_token, unique: true
  end
end
