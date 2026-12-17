require "test_helper"

class PresenceConnectionTest < ActiveSupport::TestCase
  include ActionCable::TestHelper

  setup do
    @user = User.create!(username: "presence_user", email: "presence@example.com", password: "secure-password")
    @first = SecureRandom.uuid
    @second = SecureRandom.uuid
  end

  test "first connection marks online and broadcasts once" do
    assert_broadcast_on "presence", type: "presence.changed", user_id: @user.id, online: true, version: 1 do
      PresenceConnection.refresh(@user, @first)
    end
    assert @user.reload.online
    assert_equal 1, @user.presence_connections.count
  end

  test "multiple tabs and repeated disconnects do not send false offline events" do
    PresenceConnection.refresh(@user, @first)
    assert_no_broadcasts "presence" do
      PresenceConnection.refresh(@user, @second)
      PresenceConnection.remove(@user, @first)
      PresenceConnection.remove(@user, @first)
    end
    assert @user.reload.online
    assert_broadcast_on "presence", type: "presence.changed", user_id: @user.id, online: false, version: 2 do
      PresenceConnection.remove(@user, @second)
    end
    assert_not @user.reload.online
    assert_equal 0, @user.presence_connections.count
  end

  test "heartbeats renew the same connection without duplicate broadcasts" do
    travel_to Time.current.change(usec: 0) do
      PresenceConnection.refresh(@user, @first)
      travel 90.seconds
      assert_no_broadcasts "presence" do
        PresenceConnection.refresh(@user, @first)
      end
      assert_equal 1, @user.presence_connections.count
      assert_in_delta 2.minutes.from_now.to_f, @user.presence_connections.first.expires_at.to_f, 1
      travel 40.seconds
      ExpirePresenceJob.perform_now
      assert @user.reload.online
    end
  end

  test "stale connections expire and reconnect restores presence" do
    PresenceConnection.refresh(@user, @first)
    travel 121.seconds do
      assert_broadcast_on "presence", type: "presence.changed", user_id: @user.id, online: false, version: 2 do
        ExpirePresenceJob.perform_now
      end
      assert_not @user.reload.online
      assert_equal 0, @user.presence_connections.count
      PresenceConnection.refresh(@user, @second)
      assert @user.reload.online
      assert_equal 3, @user.presence_version
    end
  end

  test "cleanup leaves an active tab online" do
    PresenceConnection.refresh(@user, @first)
    travel 90.seconds do
      PresenceConnection.refresh(@user, @second)
    end
    travel 121.seconds do
      assert_no_broadcasts "presence" do
        ExpirePresenceJob.perform_now
      end
      assert @user.reload.online
      assert_equal [@second], @user.presence_connections.pluck(:token)
    end
  end

  test "rolled back registration does not change presence or broadcast" do
    assert_no_broadcasts "presence" do
      User.transaction(requires_new: true) do
        PresenceConnection.refresh(@user, @first)
        raise ActiveRecord::Rollback
      end
    end
    assert_not @user.reload.online
    assert_equal 0, @user.presence_connections.count
  end
end
