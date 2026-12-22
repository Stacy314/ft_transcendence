require "test_helper"

class FriendshipsChannelTest < ActionCable::Channel::TestCase
  setup do
    @user = User.create!(username: "friend_channel", email: "friend_channel@example.com", password: "secure-password")
  end

  test "authenticated users receive their private friendship stream" do
    stub_connection current_user: @user
    subscribe

    assert subscription.confirmed?
    assert_has_stream "friendships:#{@user.id}"
  end

  test "anonymous subscriptions are rejected" do
    stub_connection current_user: nil
    subscribe

    assert subscription.rejected?
    assert_no_streams
  end
end
