module Schedules
  # Assigns (upserts) or clears a workout, meal plan or photo day on a client's calendar.
  class AssignSchedule
    KINDS = {
      "workout" => { model: "ScheduledWorkout", template: "WorkoutTemplate", key: :workout_template_id, assoc: :workout_template },
      "meal_plan" => { model: "ScheduledMealPlan", template: "MealPlanTemplate", key: :meal_plan_template_id, assoc: :meal_plan_template },
      "photo" => { model: "PhotoSchedule", template: nil, key: nil, assoc: nil }
    }.freeze
    MAX_RANGE_DAYS = 366

    def self.assign(trainer:, client_id:, kind:, **options)
      new(trainer: trainer, client_id: client_id, kind: kind).assign(**options)
    end

    def self.unassign(trainer:, client_id:, kind:, date:)
      new(trainer: trainer, client_id: client_id, kind: kind).unassign(date: date)
    end

    def initialize(trainer:, client_id:, kind:)
      @trainer = trainer
      @config = KINDS.fetch(kind.to_s) { raise Errors::Invalid, "kind must be one of: #{KINDS.keys.join(', ')}" }
      @client = ClientLookup.for_trainer!(trainer, client_id)
    end

    # Returns the persisted entries for the affected dates.
    def assign(start_date:, end_date: nil, days_of_week: nil, template_id: nil, label: nil)
      dates = expand_dates(start_date, end_date, days_of_week)
      template = find_template!(template_id)
      model.upsert_all(rows(dates, template, label), unique_by: %i[client_id scheduled_date])
      entries_for(dates)
    end

    # Deletes one entry; Errors::NotFound when nothing is scheduled there.
    def unassign(date:)
      date = DateParser.parse!(date, field: "scheduled_date")
      deleted = model.where(client_id: @client.id, scheduled_date: date).delete_all
      raise Errors::NotFound, "Nothing scheduled on #{date}" if deleted.zero?

      deleted
    end

    private

    def model = @config[:model].constantize

    def expand_dates(start_date, end_date, days_of_week)
      first = DateParser.parse!(start_date, field: "start_date")
      last = DateParser.parse(end_date, field: "end_date") || first
      validate_range!(first, last)
      weekdays = parse_weekdays(days_of_week)
      dates = (first..last).select { |d| weekdays.nil? || weekdays.include?(d.wday) }
      raise Errors::Invalid, "No dates in the range match days_of_week" if dates.empty?

      dates
    end

    def validate_range!(first, last)
      raise Errors::Invalid, "end_date must not be before start_date" if last < first
      return if (last - first).to_i < MAX_RANGE_DAYS

      raise Errors::Invalid, "Date range is limited to #{MAX_RANGE_DAYS} days"
    end

    def parse_weekdays(days)
      return nil if days.blank?

      Array(days).map { |d| Integer(d.to_s, exception: false) }.tap do |parsed|
        raise Errors::Invalid, "days_of_week must be integers from 0 (Sunday) to 6 (Saturday)" unless parsed.all? { |d| d&.between?(0, 6) }
      end.uniq
    end

    def find_template!(template_id)
      return nil if @config[:template].nil?
      raise Errors::Invalid, "template_id is required" if template_id.blank?

      @config[:template].constantize.find_by(id: template_id, trainer_id: @trainer.id) ||
        raise(Errors::NotFound, "Template not found")
    end

    def rows(dates, template, label)
      dates.map do |date|
        row = { trainer_id: @trainer.id, client_id: @client.id, scheduled_date: date }
        row[@config[:key]] = template.id if template
        row[:label] = label if label.present? && model == PhotoSchedule
        row
      end
    end

    def entries_for(dates)
      scope = model.where(client_id: @client.id, scheduled_date: dates).order(:scheduled_date)
      @config[:assoc] ? scope.includes(@config[:assoc]) : scope
    end
  end
end
