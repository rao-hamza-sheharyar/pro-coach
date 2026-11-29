module Api
  module V1
    module Client
      class ProfileController < ApplicationController
        before_action :authenticate!
        before_action { require_role!(:client) }

        def show
          rel = CoachingRelationship.includes(:trainer).find_by(client: current_user)
          return render json: { relationship: nil, trainer: nil } unless rel

          render json: {
            relationship: CoachingSerializer.relationship(rel),
            trainer: CoachingSerializer.trainer(rel.trainer)
          }
        end
      end
    end
  end
end
