module Coaching
  # Emails the invoice link to the client and stamps sent_at. Can be called again to resend.
  class SendInvoice
    Result = Struct.new(:invoice, :errors) do
      def success? = errors.empty?
    end

    def self.call(...) = new(...).call

    def initialize(invoice:, frontend_url: Rails.configuration.x.frontend_url)
      @invoice = invoice
      @frontend_url = frontend_url.to_s.chomp("/")
    end

    def call
      CoachingInvoiceMailer.invoice_email(@invoice, "#{@frontend_url}/invoices/#{@invoice.share_token}").deliver_now
      @invoice.update!(sent_at: Time.current, sent_to: @invoice.client.email)
      Result.new(@invoice, [])
    rescue StandardError => e
      Rails.logger.error("Invoice #{@invoice.invoice_number} email failed: #{e.class}: #{e.message}")
      Result.new(@invoice, ["Could not send the invoice email. Copy the link and share it instead."])
    end
  end
end
