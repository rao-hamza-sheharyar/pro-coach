module Api
  module V1
    module Trainer
      class InvoicesController < BaseController
        def create
          payment = CoachingPayment.joins(:coaching_relationship)
                                   .find_by(id: params[:id], coaching_relationships: { trainer_id: current_user.id })
          return not_found unless payment

          result = ::Coaching::GenerateInvoice.call(payment: payment, issued_on: CoachingSerializer.today_for(current_user))
          return render(json: { errors: result.errors }, status: :unprocessable_content) unless result.success?

          render json: { invoice: CoachingSerializer.invoice(result.invoice) }, status: result.created ? :created : :ok
        end

        def deliver
          invoice = find_invoice
          return not_found unless invoice

          result = ::Coaching::SendInvoice.call(invoice: invoice)
          return render(json: { errors: result.errors }, status: :bad_gateway) unless result.success?

          render json: { invoice: CoachingSerializer.invoice(result.invoice) }
        end

        private

        def find_invoice
          CoachingInvoice.joins(coaching_payment: :coaching_relationship)
                         .find_by(id: params[:id], coaching_relationships: { trainer_id: current_user.id })
        end

        def not_found = render(json: { error: "Not found" }, status: :not_found)
      end
    end
  end
end
