module Api
  module V1
    # Public, token-scoped. Exposes only what the form needs; never submitted data.
    class IntakesController < ApplicationController
      def show
        rel = CoachingRelationship.includes(:client, :trainer).find_by(intake_token: params[:token])
        return render(json: { error: "Not found" }, status: :not_found) unless rel

        render json: {
          client_name: rel.client.full_name,
          trainer_name: rel.trainer.full_name,
          client_track: rel.client_track,
          prep_category: rel.prep_category,
          contest_name: rel.contest_name,
          show_date: rel.show_date&.iso8601,
          completed: rel.intake_completed_at.present?
        }
      end

      def create
        result = ::Coaching::SubmitIntake.call(token: params[:token], attrs: intake_params)
        return render(json: { error: "Not found" }, status: :not_found) unless result.relationship
        return render(json: { errors: result.errors }, status: :unprocessable_content) unless result.success?

        render json: { completed: true }, status: :created
      end

      private

      def intake_params
        params.permit(*::Coaching::SubmitIntake::ATTRS, :contest_name, :show_date).to_h
      end
    end
  end
end
