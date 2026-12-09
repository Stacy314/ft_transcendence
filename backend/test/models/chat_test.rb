require "test_helper"

class ChatTest < ActiveSupport::TestCase
  include ActionCable::TestHelper

  setup do
    @alice = User.create!(username: "model_alice", email: "model_alice@example.com", password: "secure-password")
    @bob = User.create!(username: "model_bob", email: "model_bob@example.com", password: "secure-password")
    @conversation = Conversation.between(@alice, @bob)
  end

  test "private pairs and global conversation are unique" do
    assert_equal @conversation, Conversation.between(@bob, @alice)
    assert_equal Conversation.global_conversation, Conversation.global_conversation
    assert_raises ActiveRecord::RecordInvalid do
      Conversation.between(@alice, @alice)
    end
  end

  test "outsider cannot save a private message even outside the controller" do
    outsider = User.create!(username: "model_other", email: "model_other@example.com", password: "secure-password")
    message = @conversation.messages.new(sender: outsider, body: "Not allowed")
    assert_not message.valid?
    assert message.errors[:sender].any?
  end

  test "rolled back messages do not broadcast" do
    assert_no_broadcasts ChatChannel.broadcasting_for(@conversation) do
      assert_no_difference "Message.count" do
        Message.transaction(requires_new: true) do
          @conversation.messages.create!(sender: @alice, body: "Rolled back")
          raise ActiveRecord::Rollback
        end
      end
    end
  end
end
