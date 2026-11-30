require "rails_helper"

RSpec.describe CoachingInvoice do
  it "assigns INV-YYYY-XXXX numbers sequentially per year and a share token" do
    a = create(:coaching_payment).create_invoice!(issued_on: Date.new(2026, 3, 1))
    b = create(:coaching_payment).create_invoice!(issued_on: Date.new(2026, 4, 1))
    c = create(:coaching_payment).create_invoice!(issued_on: Date.new(2027, 1, 1))
    expect([a.invoice_number, b.invoice_number, c.invoice_number]).to eq(%w[INV-2026-0001 INV-2026-0002 INV-2027-0001])
    expect(a.share_token).to be_present.and(satisfy { |t| t != b.share_token })
  end

  it "keeps counting past four digits" do
    create(:coaching_payment).create_invoice!(issued_on: Date.new(2026, 1, 1), invoice_number: "INV-2026-9999")
    expect(create(:coaching_payment).create_invoice!(issued_on: Date.new(2026, 1, 2)).invoice_number).to eq("INV-2026-10000")
  end

  it "allows one invoice per payment and is removed with the payment" do
    pay = create(:coaching_payment)
    pay.create_invoice!
    expect { CoachingInvoice.new(coaching_payment: pay, invoice_number: "INV-2026-7777", share_token: "dup", issued_on: Date.current).save!(validate: false) }.to raise_error(ActiveRecord::RecordNotUnique)
    expect { pay.destroy }.to change(CoachingInvoice, :count).by(-1)
  end

  it "rejects malformed invoice numbers" do
    expect(build(:coaching_payment).build_invoice(invoice_number: "X-1")).not_to be_valid
  end
end
