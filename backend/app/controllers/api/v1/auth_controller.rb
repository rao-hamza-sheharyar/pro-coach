module Api
  module V1
    class AuthController < ApplicationController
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
        user = current_user
        return render json: { error: "Unauthorized" }, status: :unauthorized unless user

        render json: { user: user.as_json_public }, status: :ok
      end

      private

      def signup_params
        params.permit(:full_name, :email, :password, :role, :time_zone).to_h.compact_blank
      end

      def current_user
        token = request.headers["Authorization"].to_s.split(" ").last
        payload = token && JwtService.decode(token)
        payload && User.find_by(id: payload["user_id"])
      end
    end
  end
end
