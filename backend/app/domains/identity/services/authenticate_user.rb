class AuthenticateUser
  Result = Struct.new(:user, :token) do
    def success? = !user.nil?
  end

  def self.call(email:, password:)
    user = User.find_by(email: email.to_s.strip.downcase)
    return Result.new(nil, nil) unless user&.authenticate(password.to_s)

    Result.new(user, JwtService.encode({ user_id: user.id }))
  end
end
