module Schedules
  # A trainer's view of one client's scheduled items over a date window.
  class ListSchedules
    DEFAULT_SPAN_DAYS = 7
    MAX_SPAN_DAYS = 92
    KIND_ORDER = { "ScheduledWorkout" => 0, "ScheduledMealPlan" => 1, "PhotoSchedule" => 2 }.freeze

    Result = Struct.new(:from, :to, :time_zone, :entries)

    def self.call(**options) = new(**options).call

    def initialize(trainer:, client_id:, from: nil, to: nil)
      @client = ClientLookup.for_trainer!(trainer, client_id)
      @zone = ClientLookup.zone_for(@client)
      @from = DateParser.parse(from, field: "from") || @zone.today
      @to = DateParser.parse(to, field: "to") || (@from + DEFAULT_SPAN_DAYS - 1)
      validate_window!
    end

    def call
      range = @from..@to
      entries = [
        ScheduledWorkout.where(client_id: @client.id, scheduled_date: range).includes(:workout_template),
        ScheduledMealPlan.where(client_id: @client.id, scheduled_date: range).includes(:meal_plan_template),
        PhotoSchedule.where(client_id: @client.id, scheduled_date: range)
      ].flat_map(&:to_a).sort_by { |e| [e.scheduled_date, KIND_ORDER.fetch(e.class.name)] }
      Result.new(@from, @to, @zone.tzinfo.name, entries)
    end

    private

    def validate_window!
      raise Errors::Invalid, "to must not be before from" if @to < @from
      return if (@to - @from).to_i < MAX_SPAN_DAYS

      raise Errors::Invalid, "Window is limited to #{MAX_SPAN_DAYS} days"
    end
  end
end
