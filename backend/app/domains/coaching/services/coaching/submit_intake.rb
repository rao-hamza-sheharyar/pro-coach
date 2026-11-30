module Coaching
  # Token-scoped public intake submission. Resubmitting updates the existing intake.
  class SubmitIntake
    Result = Struct.new(:relationship, :intake, :errors) do
      def success? = errors.empty?
    end

    ATTRS = %i[wake_time sleep_time breakfast_time lunch_time dinner_time work_schedule preferred_workout_time
               training_days_per_week age sex height_cm weight_kg body_fat_percent primary_goal injuries_notes
               dietary_notes past_history_summary].freeze

    def self.call(...) = new(...).call

    def initialize(token:, attrs:)
      @token = token.to_s
      @attrs = attrs.to_h.symbolize_keys
    end

    def call
      relationship = CoachingRelationship.find_by(intake_token: @token) if @token.present?
      return Result.new(nil, nil, ["Intake link not found"]) unless relationship

      intake = relationship.intake || relationship.build_intake
      intake.assign_attributes(@attrs.slice(*ATTRS))

      ActiveRecord::Base.transaction do
        intake.save!
        relationship.intake_completed_at = Time.current
        sync_contest_details(relationship)
        relationship.save!
      end
      Result.new(relationship, intake, [])
    rescue ActiveRecord::RecordInvalid => e
      Result.new(relationship, intake, e.record.errors.full_messages)
    end

    private

    # Only fills in what the client provided, so "not decided yet" never wipes trainer-entered details.
    def sync_contest_details(relationship)
      return unless relationship.contest_prep?

      relationship.contest_name = @attrs[:contest_name] if @attrs[:contest_name].present?
      relationship.show_date = @attrs[:show_date] if @attrs[:show_date].present?
    end
  end
end
