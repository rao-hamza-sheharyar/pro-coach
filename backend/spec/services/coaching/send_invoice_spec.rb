require "rails_helper"

RSpec.describe Coaching::SendInvoice do
  let(:payment) { create(:coaching_payment, total_amount: 300, amount_paid: 100, status: "partial") }
  let!(:invoice) { payment.create_invoice! }

  before { ActionMailer::Base.deliveries.clear }

  it "emails the client a link and stamps sent_at" do
    result = described_class.call(invoice: invoice, frontend_url: "https://app.example.com/")
    expect(result).to be_success
    mail = ActionMailer::Base.deliveries.last
    expect(mail.to).to eq([payment.coaching_relationship.client.email])
    expect(mail.subject).to include(invoice.invoice_number)
    expect(mail.body.to_s).to include("https://app.example.com/invoices/#{invoice.share_token}", "Balance due: 200.00 GBP")
    expect(invoice.reload).to have_attributes(sent_to: payment.coaching_relationship.client.email)
    expect(invoice.sent_at).to be_present
  end

  it "reports a friendly error and does not stamp sent_at when delivery fails" do
    allow_any_instance_of(ActionMailer::MessageDelivery).to receive(:deliver_now).and_raise(Errno::ECONNREFUSED)
    result = described_class.call(invoice: invoice)
    expect(result).not_to be_success
    expect(result.errors.first).to match(/Could not send/)
    expect(invoice.reload.sent_at).to be_nil
  end
end
