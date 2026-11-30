module Coaching
  # Returns the invoice for a payment, creating it on first request (idempotent).
  class GenerateInvoice
    Result = Struct.new(:invoice, :created, :errors) do
      def success? = errors.empty?
    end

    MAX_ATTEMPTS = 3

    def self.call(...) = new(...).call

    def initialize(payment:, issued_on: nil)
      @payment = payment
      @issued_on = issued_on
    end

    def call
      existing = @payment.invoice
      return Result.new(existing, false, []) if existing

      attempts = 0
      begin
        invoice = @payment.create_invoice!(issued_on: @issued_on)
        Result.new(invoice, true, [])
      rescue ActiveRecord::RecordNotUnique
        # Lost a race for the invoice number (retry) or for the payment itself (return the winner).
        winner = CoachingInvoice.find_by(coaching_payment_id: @payment.id)
        return Result.new(winner, false, []) if winner

        attempts += 1
        retry if attempts < MAX_ATTEMPTS
        Result.new(nil, false, ["Could not generate an invoice number, please try again"])
      rescue ActiveRecord::RecordInvalid => e
        Result.new(nil, false, e.record.errors.full_messages)
      end
    end
  end
end
