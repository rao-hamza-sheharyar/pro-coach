module Coaching
  # Records a payment/cycle for a relationship. Earlier payments are kept as history;
  # the latest cycle (by start date) is the active summary.
  class RecordPayment
    Result = Struct.new(:payment, :errors) do
      def success? = errors.empty?
    end

    ATTRS = %i[status total_amount amount_paid currency paid_on cycle_weeks cycle_start_date renewal_date
               payment_method notes].freeze

    def self.call(...) = new(...).call

    def initialize(relationship:, attrs:)
      @relationship = relationship
      @attrs = attrs.to_h.symbolize_keys.slice(*ATTRS)
    end

    def call
      payment = @relationship.payments.build(@attrs)
      if payment.save
        Result.new(payment, [])
      else
        @relationship.payments.delete(payment)
        Result.new(payment, payment.errors.full_messages)
      end
    end
  end
end
