module Api
  module V1
    module Trainer
      class ClientsController < ApplicationController
        before_action :authenticate!
        before_action { require_role!(:trainer) }

        def index
          rels = CoachingRelationship.where(trainer: current_user).includes(:client).order(:created_at)
          render json: { clients: rels.map { |r| payload(r) } }
        end

        def create
          result = ::Coaching::OnboardClient.call(trainer: current_user, **onboard_params)
          if result.success?
            render json: payload(result.relationship).merge(temp_password: result.temp_password), status: :created
          else
            render json: { errors: result.errors }, status: :unprocessable_content
          end
        end

        def update
          rel = CoachingRelationship.find_by(trainer: current_user, client_id: params[:id])
          return render json: { error: "Not found" }, status: :not_found unless rel

          if rel.update(params.permit(:status, :goal, :notes))
            render json: payload(rel)
          else
            render json: { errors: rel.errors.full_messages }, status: :unprocessable_content
          end
        end

        private

        def payload(rel)
          { client: CoachingSerializer.client(rel.client), relationship: CoachingSerializer.relationship(rel) }
        end

        def onboard_params
          params.permit(:full_name, :email, :goal, :starting_weight_kg, :notes, :time_zone, :password)
                .to_h.symbolize_keys.reverse_merge(full_name: nil, email: nil)
        end
      end
    end
  end
end
