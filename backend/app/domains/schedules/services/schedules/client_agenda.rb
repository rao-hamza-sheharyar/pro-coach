module Schedules
  # Builds a client's rolling agenda, with "today" evaluated in the client's own time zone.
  class ClientAgenda
    DEFAULT_DAYS = 3
    MAX_DAYS = 14
    RELATIVE_LABELS = ["Today", "Tomorrow", "Day After"].freeze

    Day = Struct.new(:date, :label, :workout, :meal_plan, :photo) do
      def photo_required? = !photo.nil?
    end
    Result = Struct.new(:time_zone, :today, :days)

    def self.call(**options) = new(**options).call

    def initialize(client:, start_date: nil, days: DEFAULT_DAYS)
      @client = client
      @zone = ClientLookup.zone_for(client)
      @today = @zone.today
      @start_date = DateParser.parse(start_date, field: "start_date") || @today
      @days = parse_days(days)
    end

    def call
      dates = (@start_date...(@start_date + @days)).to_a
      workouts = index(ScheduledWorkout.where(client_id: @client.id, scheduled_date: dates)
                         .includes(workout_template: :workout_exercises))
      meals = index(ScheduledMealPlan.where(client_id: @client.id, scheduled_date: dates)
                      .includes(meal_plan_template: :meal_slots))
      photos = index(PhotoSchedule.where(client_id: @client.id, scheduled_date: dates))

      days = dates.map do |date|
        Day.new(date, label_for(date), workouts[date]&.workout_template, meals[date]&.meal_plan_template, photos[date])
      end
      Result.new(@zone.tzinfo.name, @today, days)
    end

    private

    def index(scope) = scope.index_by(&:scheduled_date)

    def parse_days(value)
      return DEFAULT_DAYS if value.blank?

      Integer(value.to_s, exception: false)&.then { |n| n if n.between?(1, MAX_DAYS) } ||
        raise(Errors::Invalid, "days must be an integer between 1 and #{MAX_DAYS}")
    end

    def label_for(date)
      offset = (date - @today).to_i
      offset.between?(0, RELATIVE_LABELS.size - 1) ? RELATIVE_LABELS[offset] : date.strftime("%a %-d %b")
    end
  end
end
