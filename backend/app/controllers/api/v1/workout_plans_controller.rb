module Api
  module V1
    class WorkoutPlansController < ApplicationController
      include ScheduleErrorHandling

      before_action :authenticate!
      before_action { require_role!(:trainer) }

      def show
        client = Schedules::ClientLookup.for_trainer!(current_user, params[:client_id])
        plan = WorkoutPlan.includes(days: { day_exercises: :exercise }).find_by(client_id: client.id, active: true)
        render json: { workout_plan: plan && PlansSerializer.workout_plan(plan) }
      end

      def create = save(:created)
      def update = save(:ok)

      private

      def save(status)
        result = ::Plans::SaveWorkoutPlan.call(
          trainer: current_user, client_id: params[:client_id], attrs: params.permit(:name, :notes, :duration_mode, :duration_value, :days_per_week).to_h.symbolize_keys, days: days_params
        )
        if result.success?
          render json: { workout_plan: PlansSerializer.workout_plan(result.plan) }, status: status
        else
          render json: { errors: result.errors }, status: :unprocessable_content
        end
      end

      def days_params
        permitted = params.permit(days: [:title, :week_number, :day_type, :cardio_type, :cardio_minutes, :cardio_notes, { exercises: %i[exercise_id sets reps rest_seconds notes] }])
        permitted[:days].to_a.map { |d| d.to_h.symbolize_keys.merge(exercises: Array(d[:exercises]).map { |e| e.to_h.symbolize_keys }) }
      end
    end
  end
end
