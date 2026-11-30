module Schedules
  module ClientLookup
    module_function

    # The trainer's own client, or Errors::NotFound (also for clients of other trainers).
    def for_trainer!(trainer, client_id)
      CoachingRelationship.includes(:client).find_by(trainer_id: trainer.id, client_id: client_id)&.client ||
        raise(Errors::NotFound, "Client not found")
    end

    def zone_for(client)
      ActiveSupport::TimeZone[client.time_zone] || ActiveSupport::TimeZone["Europe/London"]
    end
  end
end
