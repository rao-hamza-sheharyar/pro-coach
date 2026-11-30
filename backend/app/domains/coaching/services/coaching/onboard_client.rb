module Coaching
  class OnboardClient
    Result = Struct.new(:client, :relationship, :temp_password, :errors) do
      def success? = errors.empty?
    end

    def self.call(...) = new(...).call

    def initialize(trainer:, full_name:, email:, goal: nil, starting_weight_kg: nil, notes: nil,
                   time_zone: nil, password: nil, client_track: nil, prep_category: nil,
                   contest_name: nil, show_date: nil, payment: nil)
      @trainer = trainer
      @attrs = { full_name: full_name, email: email, time_zone: time_zone.presence || trainer.time_zone }
      @rel_attrs = { goal: goal, starting_weight_kg: starting_weight_kg, notes: notes,
                     client_track: client_track.presence || "general_fitness", prep_category: prep_category,
                     contest_name: contest_name, show_date: show_date }
      @payment_attrs = payment.presence
      @password = password.presence || SecureRandom.alphanumeric(12)
    end

    def call
      client = User.new(@attrs.merge(role: :client, password: @password))
      relationship = CoachingRelationship.new(@rel_attrs.merge(trainer: @trainer, client: client))

      ActiveRecord::Base.transaction do
        client.save!
        relationship.save!
        record_payment!(relationship) if @payment_attrs
      end
      Result.new(client, relationship, @password, [])
    rescue ActiveRecord::RecordInvalid => e
      errors = (client.errors.full_messages + relationship.errors.full_messages.reject { |m| m =~ /\AClient (is invalid|must exist)/ }).uniq
      errors = e.record.errors.full_messages.map { |m| "Payment: #{m}" } if errors.empty? && e.record.is_a?(CoachingPayment)
      Result.new(client, relationship, nil, errors)
    end

    private

    def record_payment!(relationship)
      result = RecordPayment.call(relationship: relationship, attrs: @payment_attrs)
      raise ActiveRecord::RecordInvalid, result.payment unless result.success?
    end
  end
end
