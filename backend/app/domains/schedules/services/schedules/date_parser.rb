module Schedules
  module DateParser
    module_function

    # Returns a Date, or nil when +value+ is blank. Raises Errors::Invalid when malformed.
    def parse(value, field:)
      return value if value.is_a?(Date)
      return nil if value.blank?

      Date.iso8601(value.to_s)
    rescue Date::Error
      raise Errors::Invalid, "#{field} must be a valid date (YYYY-MM-DD)"
    end

    def parse!(value, field:)
      parse(value, field: field) || raise(Errors::Invalid, "#{field} is required")
    end
  end
end
