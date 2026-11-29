module Api
  module V1
    module Trainer
      class WorkoutTemplatesController < BaseController
        before_action :set_template, only: %i[show update destroy]

        def index
          templates = scope.includes(:workout_exercises).order(:created_at)
          render json: { workout_templates: templates.map { |t| PlansSerializer.workout_template(t) } }
        end

        def show
          render json: { workout_template: PlansSerializer.workout_template(@template) }
        end

        def create
          save(scope.new, :created)
        end

        def update
          save(@template, :ok)
        end

        def destroy
          @template.destroy!
          head :no_content
        end

        private

        def scope = WorkoutTemplate.where(trainer: current_user)

        def set_template
          @template = scope.find_by(id: params[:id])
          render json: { error: "Not found" }, status: :not_found unless @template
        end

        def save(template, status)
          result = ::Plans::SaveWorkoutTemplate.call(
            template: template, attrs: template_params, children: children_params
          )
          if result.success?
            render json: { workout_template: PlansSerializer.workout_template(result.template.reload) }, status: status
          else
            render json: { errors: result.errors }, status: :unprocessable_content
          end
        end

        def template_params
          params.permit(:name, :notes).to_h
        end

        def children_params
          return unless params.key?(:exercises)

          params.permit(exercises: %i[name sets reps rest_seconds target_notes])[:exercises].to_a.map(&:to_h)
        end
      end
    end
  end
end
