require "test_helper"

class ChatChannelTest < ActionCable::Channel::TestCase
  setup do
    @alice = User.create!(username: "channel_alice", email: "channel_alice@example.com", password: "secure-password")
    @bob = User.create!(username: "channel_bob", email: "channel_bob@example.com", password: "secure-password")
    @other = User.create!(username: "channel_other", email: "channel_other@example.com", password: "secure-password")
    @conversation = Conversation.between(@alice, @bob)
  end

  test "participants can subscribe" do
    stub_connection current_user: @alice
    subscribe conversation_id: @conversation.id
    assert subscription.confirmed?
    assert_has_stream_for @conversation
    unsubscribe
    assert_no_streams
  end

  test "outsiders cannot subscribe to another conversation" do
    stub_connection current_user: @other
    subscribe conversation_id: @conversation.id
    assert subscription.rejected?
    assert_no_streams
  end

  test "authenticated users can subscribe to global" do
    stub_connection current_user: @alice
    global = Conversation.global_conversation
    subscribe conversation_id: global.id
    assert subscription.confirmed?
    assert_has_stream_for global
  end

  test "unknown conversations are rejected" do
    stub_connection current_user: @alice
    subscribe conversation_id: 0
    assert subscription.rejected?
  end
end
