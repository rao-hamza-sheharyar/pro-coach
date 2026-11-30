module Api
  module V1
    module Trainer
      class ClientsController < BaseController
        TRACK_FIELDS = %i[client_track prep_category contest_name show_date].freeze
        PAYMENT_FIELDS = Coaching::RecordPayment::ATTRS

        def index
          rels = CoachingRelationship.where(trainer: current_user).includes(:client, :trainer, payments: :invoice).contest_prep_first
          render json: { clients: rels.map { |r| payload(r) } }
        end

        def show
          rel = find_relationship
          return not_found unless rel

          render json: payload(rel).merge(
            intake: CoachingSerializer.intake(rel.intake),
            payments: rel.payments.sort_by { |p| [p.cycle_start_date, p.id] }.reverse.map { |p| CoachingSerializer.payment(p, trainer: current_user) }
          )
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
          rel = find_relationship
          return not_found unless rel

          if rel.update(params.permit(:status, :goal, :notes, *TRACK_FIELDS))
            render json: payload(rel)
          else
            render json: { errors: rel.errors.full_messages }, status: :unprocessable_content
          end
        end

        private

        def find_relationship = CoachingRelationship.find_by(trainer: current_user, client_id: params[:id])

        def not_found = render(json: { error: "Not found" }, status: :not_found)

        def payload(rel)
          {
            client: CoachingSerializer.client(rel.client),
            relationship: CoachingSerializer.trainer_relationship(rel),
            payment: CoachingSerializer.payment(rel.current_payment, trainer: rel.trainer)
          }
        end

        def onboard_params
          params.permit(:full_name, :email, :goal, :starting_weight_kg, :notes, :time_zone, :password,
                        *TRACK_FIELDS, payment: PAYMENT_FIELDS)
                .to_h.symbolize_keys.reverse_merge(full_name: nil, email: nil)
        end
      end
    end
  end
end
