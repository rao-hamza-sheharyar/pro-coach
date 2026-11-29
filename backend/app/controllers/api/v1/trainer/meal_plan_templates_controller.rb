module Api
  module V1
    module Trainer
      class MealPlanTemplatesController < BaseController
        before_action :set_template, only: %i[show update destroy]

        def index
          templates = scope.includes(:meal_slots).order(:created_at)
          render json: { meal_plan_templates: templates.map { |t| PlansSerializer.meal_plan_template(t) } }
        end

        def show
          render json: { meal_plan_template: PlansSerializer.meal_plan_template(@template) }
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

        def scope = MealPlanTemplate.where(trainer: current_user)

        def set_template
          @template = scope.find_by(id: params[:id])
          render json: { error: "Not found" }, status: :not_found unless @template
        end

        def save(template, status)
          result = ::Plans::SaveMealPlanTemplate.call(
            template: template, attrs: template_params, children: children_params
          )
          if result.success?
            render json: { meal_plan_template: PlansSerializer.meal_plan_template(result.template.reload) }, status: status
          else
            render json: { errors: result.errors }, status: :unprocessable_content
          end
        end

        def template_params
          params.permit(:name, :daily_calories, :protein_g, :carbs_g, :fats_g, :notes).to_h
        end

        def children_params
          return unless params.key?(:meal_slots)

          params.permit(meal_slots: %i[title scheduled_time items_summary])[:meal_slots].to_a.map(&:to_h)
        end
      end
    end
  end
end
