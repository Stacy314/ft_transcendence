require "test_helper"

class PresenceChannelTest < ActionCable::Channel::TestCase
  setup do
    @user = User.create!(username: "presence_channel", email: "presence_channel@example.com", password: "secure-password")
  end

  test "authenticated subscriber gets versioned statuses without personal fields" do
    stub_connection current_user: @user
    subscribe
    assert subscription.confirmed?
    assert_has_stream "presence"
    perform :snapshot
    payload = transmissions.last
    assert_equal "presence.snapshot", payload["type"]
    status = payload.fetch("users").find { |entry| entry["user_id"] == @user.id }
    assert_equal({ "user_id" => @user.id, "online" => false, "version" => 0 }, status)
    unsubscribe
    assert_no_streams
  end

  test "anonymous subscription is rejected" do
    stub_connection current_user: nil
    subscribe
    assert subscription.rejected?
    assert_no_streams
  end

  test "heartbeat renews only the authenticated connection" do
    stub_connection current_user: @user
    user = @user
    token = SecureRandom.uuid
    connection.define_singleton_method(:refresh_presence) { PresenceConnection.refresh(user, token) }
    subscribe
    perform :heartbeat, user_id: 0
    assert @user.reload.online
    assert_equal [@user.id], PresenceConnection.pluck(:user_id)
    perform :heartbeat
    assert_equal 1, @user.presence_connections.count
  end
end
