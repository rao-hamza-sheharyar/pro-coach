class RegisterUser
  Result = Struct.new(:user, :token) do
    def success? = user.persisted?
  end

  def self.call(params)
    user = User.new(params)
    return Result.new(user, nil) unless user.save

    Result.new(user, JwtService.encode({ user_id: user.id }))
  end
end
