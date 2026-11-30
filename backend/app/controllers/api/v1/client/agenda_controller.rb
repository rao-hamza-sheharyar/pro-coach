module Api
  module V1
    module Client
      class AgendaController < BaseController
        include ScheduleErrorHandling

        def show
          result = ::Schedules::ClientAgenda.call(client: current_user, start_date: params[:start_date], days: params[:days])
          render json: ScheduleSerializer.agenda(result)
        end
      end
    end
  end
end
