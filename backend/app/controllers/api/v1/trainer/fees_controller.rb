module Api
  module V1
    module Trainer
      class FeesController < BaseController
        def index
          today = CoachingSerializer.today_for(current_user)
          result = ::Coaching::FeesOverview.call(trainer: current_user, status: params[:status], query: params[:q], today: today)
          render json: {
            summary: result.summary,
            counts: result.counts,
            payments: result.rows.map { |r| CoachingSerializer.fee_row(r, trainer: current_user) }
          }
        end
      end
    end
  end
end
