module Plans
  # Creates or replaces a client's active workout plan (days and exercises, ordered by array index) atomically.
  class SaveWorkoutPlan
    Result = Struct.new(:plan, :errors) do
      def success? = errors.empty?
    end

    def self.call(**options) = new(**options).call

    def initialize(trainer:, client_id:, attrs:, days:)
      @client = Schedules::ClientLookup.for_trainer!(trainer, client_id)
      @days = days.each_with_index.sort_by { |d, i| [d[:week_number].to_i.nonzero? || 1, i] }.map(&:first)
      @attrs = with_duration_defaults(attrs)
    end

    def call
      plan = WorkoutPlan.find_or_initialize_by(client_id: @client.id, active: true)
      ActiveRecord::Base.transaction do
        plan.assign_attributes(@attrs)
        plan.validate!
        structure_error = structure_error_for(plan)
        return Result.new(plan, [structure_error]) if structure_error

        plan.save!
        plan.days.destroy_all
        @days.each_with_index { |day, i| build_day(plan, day, i) }
      end
      Result.new(plan.reload, [])
    rescue ActiveRecord::RecordInvalid => e
      Result.new(plan, [message_for(e)])
    end

    private

    # Plans sent without a duration are treated as a single week of N training days.
    def with_duration_defaults(attrs)
      attrs = attrs.compact
      return attrs if attrs[:duration_mode].present?

      attrs.merge(duration_mode: "days", duration_value: @days.size, days_per_week: [@days.size, 1].max)
    end

    # Every week must carry exactly days_per_week training days.
    def structure_error_for(plan)
      weeks = @days.group_by { |d| d[:week_number].to_i.nonzero? || 1 }
      expected = (1..plan.total_weeks).to_a
      return nil if weeks.keys.sort == expected && weeks.values.all? { |d| d.size == plan.days_per_week }

      "Plan must include #{plan.days_per_week} #{'day'.pluralize(plan.days_per_week)} in each of its #{plan.total_weeks} #{'week'.pluralize(plan.total_weeks)}"
    end

    def build_day(plan, day, index)
      @day_index = index
      record = plan.days.create!(day_attributes(day, index))
      # Rest days carry no strength work; anything sent for them is ignored.
      exercises = record.rest? ? [] : Array(day[:exercises])
      if record.day_type == "workout" && exercises.empty? && record.cardio_type.nil?
        record.errors.add(:base, "Add at least one exercise or cardio, or mark the day as a rest day")
        raise ActiveRecord::RecordInvalid, record
      end
      exercises.each_with_index do |ex, i|
        @exercise_index = i
        record.day_exercises.create!(ex.slice(:exercise_id, :sets, :reps, :rest_seconds, :notes).merge(position: i))
      end
      @exercise_index = nil
    end

    def day_attributes(day, index)
      cardio = day[:cardio_type].presence
      {
        title: day[:title], position: index, week_number: day[:week_number].to_i.nonzero? || 1,
        day_type: day[:day_type].presence || "workout", cardio_type: cardio,
        cardio_minutes: cardio ? day[:cardio_minutes].presence : nil, cardio_notes: cardio ? day[:cardio_notes].presence : nil
      }
    end

    def message_for(error)
      where = case error.record
              when WorkoutDayExercise then "Day #{@day_index + 1}, exercise #{@exercise_index + 1}: "
              when WorkoutDay then "Day #{@day_index + 1}: "
              else ""
              end
      where + error.record.errors.full_messages.to_sentence
    end
  end
end
