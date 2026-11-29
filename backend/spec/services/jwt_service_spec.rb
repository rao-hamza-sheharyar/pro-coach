require "rails_helper"

RSpec.describe JwtService do
  it "round-trips a payload" do
    token = described_class.encode({ user_id: 42 })
    expect(described_class.decode(token)).to include("user_id" => 42)
  end

  it "sets a 7 day expiry by default" do
    freeze = Time.current
    allow(Time).to receive(:current).and_return(freeze)
    exp = described_class.decode(described_class.encode({ user_id: 1 }))["exp"]
    expect(exp).to be_within(5).of(7.days.from_now.to_i)
  end

  it "accepts a custom expiry" do
    token = described_class.encode({ user_id: 1 }, 1.hour.from_now)
    expect(described_class.decode(token)["exp"]).to be_within(5).of(1.hour.from_now.to_i)
  end

  it "returns nil for an expired token" do
    token = described_class.encode({ user_id: 1 }, 1.minute.ago)
    expect(described_class.decode(token)).to be_nil
  end

  it "returns nil for garbage" do
    expect(described_class.decode("garbage")).to be_nil
    expect(described_class.decode("")).to be_nil
    expect(described_class.decode(nil)).to be_nil
  end

  it "returns nil for a tampered payload" do
    header, _payload, signature = described_class.encode({ user_id: 1 }).split(".")
    forged = Base64.urlsafe_encode64({ user_id: 2, exp: 1.day.from_now.to_i }.to_json, padding: false)
    expect(described_class.decode([header, forged, signature].join("."))).to be_nil
  end

  it "returns nil for a token signed with another secret" do
    token = JWT.encode({ user_id: 1, exp: 1.day.from_now.to_i }, "other-secret", "HS256")
    expect(described_class.decode(token)).to be_nil
  end

  it "rejects tokens using the none algorithm" do
    token = JWT.encode({ user_id: 1, exp: 1.day.from_now.to_i }, nil, "none")
    expect(described_class.decode(token)).to be_nil
  end
end
