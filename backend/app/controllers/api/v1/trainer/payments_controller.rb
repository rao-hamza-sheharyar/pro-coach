module Api
  module V1
    module Trainer
      class PaymentsController < BaseController
        before_action :load_relationship

        def index
          payments = @relationship.payments.includes(:invoice).order(cycle_start_date: :desc, id: :desc)
          render json: { payments: payments.map { |p| CoachingSerializer.payment(p, trainer: current_user) } }
        end

        def create
          result = ::Coaching::RecordPayment.call(relationship: @relationship, attrs: payment_params)
          if result.success?
            render json: { payment: CoachingSerializer.payment(result.payment, trainer: current_user) }, status: :created
          else
            render json: { errors: result.errors }, status: :unprocessable_content
          end
        end

        def update
          payment = @relationship.payments.find_by(id: params[:id])
          return render(json: { error: "Not found" }, status: :not_found) unless payment

          if payment.update(payment_params)
            render json: { payment: CoachingSerializer.payment(payment, trainer: current_user) }
          else
            render json: { errors: payment.errors.full_messages }, status: :unprocessable_content
          end
        end

        private

        def load_relationship
          @relationship = CoachingRelationship.find_by(trainer: current_user, client_id: params[:client_id])
          render(json: { error: "Not found" }, status: :not_found) unless @relationship
        end

        def payment_params = params.permit(*::Coaching::RecordPayment::ATTRS).to_h
      end
    end
  end
end
