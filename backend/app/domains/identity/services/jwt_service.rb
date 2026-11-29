class JwtService
  ALGORITHM = "HS256".freeze
  EXPIRY = 7.days

  def self.secret
    Rails.application.secret_key_base
  end

  def self.encode(payload, expires_at = EXPIRY.from_now)
    JWT.encode(payload.merge(exp: expires_at.to_i), secret, ALGORITHM)
  end

  # Returns the payload hash (string keys) or nil if invalid/expired.
  def self.decode(token)
    JWT.decode(token, secret, true, algorithm: ALGORITHM).first
  rescue JWT::DecodeError
    nil
  end
end
