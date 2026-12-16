require "test_helper"

class ApplicationCable::ConnectionTest < ActionCable::Connection::TestCase
  test "connection identifies the user from the session" do
    user = User.create!(username: "cable_user", email: "cable@example.com", password: "secure-password")
    connect "/cable", session: { user_id: user.id }
    assert_equal user, connection.current_user
    assert user.reload.online
    assert_equal 1, user.presence_connections.count
    connection.refresh_presence
    assert_equal 1, user.presence_connections.count
    disconnect
    assert_not user.reload.online
    assert_equal 0, user.presence_connections.count
  end

  test "connection rejects anonymous clients and ignores a supplied user id" do
    assert_reject_connection { connect "/cable", params: { user_id: 1 } }
  end

  test "connection rejects a session for a deleted user" do
    assert_reject_connection { connect "/cable", session: { user_id: 0 } }
  end
end
