module ScheduleErrorHandling
  extend ActiveSupport::Concern

  included do
    rescue_from Schedules::Errors::NotFound do |e|
      render json: { error: e.message }, status: :not_found
    end

    rescue_from Schedules::Errors::Invalid do |e|
      render json: { errors: [e.message] }, status: :unprocessable_content
    end
  end
end
