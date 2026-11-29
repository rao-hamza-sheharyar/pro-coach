class ApplicationController < ActionController::API
  private

  def current_user
    return @current_user if defined?(@current_user)

    token = request.headers["Authorization"].to_s.split(" ").last
    payload = token && JwtService.decode(token)
    @current_user = payload && User.find_by(id: payload["user_id"])
  end

  def authenticate!
    render json: { error: "Unauthorized" }, status: :unauthorized unless current_user
  end

  def require_role!(role)
    return if performed?

    render json: { error: "Forbidden" }, status: :forbidden unless current_user.public_send("#{role}?")
  end
end
