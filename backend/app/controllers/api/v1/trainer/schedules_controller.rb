module Api
  module V1
    module Trainer
      class SchedulesController < BaseController
        include ScheduleErrorHandling

        def index
          result = ::Schedules::ListSchedules.call(
            trainer: current_user, client_id: params[:client_id], from: params[:from], to: params[:to]
          )
          render json: ScheduleSerializer.window(result)
        end

        def assign
          entries = ::Schedules::AssignSchedule.assign(
            trainer: current_user, client_id: params[:client_id], kind: params[:kind], **assign_options
          )
          render json: { items: entries.map { |e| ScheduleSerializer.item(e) } }
        end

        def unassign
          ::Schedules::AssignSchedule.unassign(
            trainer: current_user, client_id: params[:client_id], kind: params[:kind], date: params[:scheduled_date]
          )
          head :no_content
        end

        private

        def assign_options
          params.permit(:template_id, :start_date, :end_date, :label, days_of_week: []).to_h.symbolize_keys
                .reverse_merge(start_date: nil)
        end
      end
    end
  end
end
