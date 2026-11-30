module Schedules
  module Errors
    class Base < StandardError; end

    # A referenced client/template/entry does not exist or is not owned by the trainer (-> 404).
    class NotFound < Base; end

    # The request itself is malformed or violates a scheduling rule (-> 422).
    class Invalid < Base; end
  end
end
