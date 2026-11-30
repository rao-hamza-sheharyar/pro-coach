require "rails_helper"

RSpec.describe Coaching::GenerateInvoice do
  let!(:payment) { create(:coaching_payment) }

  it "creates an invoice with the given issue date" do
    result = described_class.call(payment: payment, issued_on: Date.new(2026, 12, 1))
    expect(result).to be_success
    expect(result.created).to be(true)
    expect(result.invoice).to have_attributes(issued_on: Date.new(2026, 12, 1), invoice_number: "INV-2026-0001")
  end

  it "returns the existing invoice instead of creating another" do
    first = described_class.call(payment: payment).invoice
    again = described_class.call(payment: payment.reload)
    expect(again.created).to be(false)
    expect(again.invoice).to eq(first)
    expect(CoachingInvoice.count).to eq(1)
  end

  it "returns the winner when another request created the invoice first" do
    stale = CoachingPayment.find(payment.id)
    CoachingInvoice.create!(coaching_payment: payment) # created by a concurrent request
    allow(stale).to receive(:invoice).and_return(nil)
    allow(stale).to receive(:create_invoice!).and_raise(ActiveRecord::RecordNotUnique)

    result = described_class.call(payment: stale)
    expect(result).to be_success
    expect(result.created).to be(false)
    expect(result.invoice.coaching_payment_id).to eq(payment.id)
  end
end
