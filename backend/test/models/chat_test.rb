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

  test "global retains the latest fifty messages and deletes the oldest" do
    global = Conversation.global_conversation
    messages = 50.times.map { |i| global.messages.create!(sender: @alice, body: "Global #{i}") }
    assert_equal 50, global.messages.count
    latest = global.messages.create!(sender: @bob, body: "Message 51")

    assert_equal 50, global.messages.count
    assert_not Message.exists?(messages.first.id)
    assert_equal messages.drop(1).map(&:id) + [latest.id], global.messages.order(:id).pluck(:id)
  end

  test "private conversations keep history beyond fifty messages" do
    first = @conversation.messages.create!(sender: @alice, body: "First private message")
    50.times { |i| @conversation.messages.create!(sender: @bob, body: "Private #{i}") }
    assert_equal 51, @conversation.messages.count
    assert Message.exists?(first.id)
  end

  test "rolling back a global message also rolls back cleanup" do
    global = Conversation.global_conversation
    50.times { |i| global.messages.create!(sender: @alice, body: "Original #{i}") }
    original_ids = global.messages.order(:id).pluck(:id)

    assert_no_broadcasts ChatChannel.broadcasting_for(global) do
      Message.transaction(requires_new: true) do
        global.messages.create!(sender: @bob, body: "Rolled back")
        raise ActiveRecord::Rollback
      end
    end
    assert_equal original_ids, global.messages.order(:id).pluck(:id)
  end
end
