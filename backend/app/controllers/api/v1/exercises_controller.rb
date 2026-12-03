module Api
  module V1
    class ExercisesController < ApplicationController
      before_action :authenticate!

      def index
        exercises = Exercise.search(params[:q]).for_body_part(params[:body_part])
                            .for_sub_part(params[:sub_part]).for_equipment(params[:equipment]).order(:body_part, :name)
        render json: { exercises: exercises.map { |e| PlansSerializer.exercise(e) }, filters: filters }
      end

      private

      def filters
        {
          body_parts: Exercise.distinct.order(:body_part).pluck(:body_part),
          sub_parts: Exercise.where.not(sub_part: nil).distinct.order(:sub_part).pluck(:body_part, :sub_part)
                             .group_by(&:first).transform_values { |pairs| pairs.map(&:last) },
          equipment: Exercise.where.not(equipment: nil).distinct.order(:equipment).pluck(:equipment)
        }
      end
    end
  end
end
