module Api
  module V1
    class AuthController < ApplicationController
      before_action :authenticate!, only: :me

      def signup
        result = RegisterUser.call(signup_params)
        if result.success?
          render json: { token: result.token, user: result.user.as_json_public }, status: :created
        else
          render json: { errors: result.user.errors.full_messages }, status: :unprocessable_content
        end
      end

      def login
        result = AuthenticateUser.call(email: params[:email], password: params[:password])
        if result.success?
          render json: { token: result.token, user: result.user.as_json_public }, status: :ok
        else
          render json: { error: "Invalid email or password" }, status: :unauthorized
        end
      end

      def me
        render json: { user: current_user.as_json_public }, status: :ok
      end

      private

      def signup_params
        params.permit(:full_name, :email, :password, :role, :time_zone).to_h.compact_blank
      end
    end
  end
end
