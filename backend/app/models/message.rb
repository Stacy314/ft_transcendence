class Message < ApplicationRecord
  GLOBAL_HISTORY_LIMIT = 50
  belongs_to :conversation
  belongs_to :sender, class_name: "User"

  normalizes :body, with: ->(body) { body.strip }
  validates :body, presence: true, length: { maximum: 2000 }
  validate :sender_is_participant
  around_create :retain_global_history

  # Never publish a message that could still be rolled back.
  after_create_commit :broadcast_message

  def chat_json
    { id: id, threadId: conversation_id, senderId: sender_id,
      text: body, time: (created_at.to_f * 1000).to_i,
      sender: sender.as_json(only: %i[id username]) }
  end

  private

  def retain_global_history
    return yield unless conversation.kind == "global"

    conversation.with_lock do
      yield
      retained_ids = conversation.messages.order(id: :desc).limit(GLOBAL_HISTORY_LIMIT).select(:id)
      conversation.messages.where.not(id: retained_ids).delete_all
    end
  end

  def sender_is_participant
    errors.add(:sender, "is not a participant") unless conversation&.accessible_by?(sender)
  end

  def broadcast_message
    ChatChannel.broadcast_to(conversation, { type: "message.created", message: chat_json })
  end
end
