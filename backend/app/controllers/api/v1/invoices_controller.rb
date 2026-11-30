module Api
  module V1
    # Public, token-scoped, read-only.
    class InvoicesController < ApplicationController
      def show
        invoice = CoachingInvoice.includes(coaching_payment: { coaching_relationship: %i[client trainer] }).find_by(share_token: params[:token])
        return render(json: { error: "Not found" }, status: :not_found) unless invoice

        render json: { invoice: CoachingSerializer.invoice_document(invoice) }
      end
    end
  end
end
