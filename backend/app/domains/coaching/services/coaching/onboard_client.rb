module Coaching
  class OnboardClient
    Result = Struct.new(:client, :relationship, :temp_password, :errors) do
      def success? = errors.empty?
    end

    def self.call(...) = new(...).call

    def initialize(trainer:, full_name:, email:, goal: nil, starting_weight_kg: nil, notes: nil,
                   time_zone: nil, password: nil)
      @trainer = trainer
      @attrs = { full_name: full_name, email: email, time_zone: time_zone.presence || trainer.time_zone }
      @rel_attrs = { goal: goal, starting_weight_kg: starting_weight_kg, notes: notes }
      @password = password.presence || SecureRandom.alphanumeric(12)
    end

    def call
      client = User.new(@attrs.merge(role: :client, password: @password))
      relationship = CoachingRelationship.new(@rel_attrs.merge(trainer: @trainer, client: client))

      ActiveRecord::Base.transaction do
        client.save!
        relationship.save!
      end
      Result.new(client, relationship, @password, [])
    rescue ActiveRecord::RecordInvalid
      errors = (client.errors.full_messages + relationship.errors.full_messages.reject { |m| m =~ /\AClient (is invalid|must exist)/ }).uniq
      Result.new(client, relationship, nil, errors)
    end
  end
end
