class Message < ApplicationRecord
  belongs_to :conversation
  belongs_to :sender, class_name: "User"

  normalizes :body, with: ->(body) { body.strip }
  validates :body, presence: true, length: { maximum: 2000 }
  validate :sender_is_participant

  # Never publish a message that could still be rolled back.
  after_create_commit :broadcast_message

  def chat_json
    { id: id, threadId: conversation_id, senderId: sender_id,
      text: body, time: (created_at.to_f * 1000).to_i }
  end

  private

  def sender_is_participant
    errors.add(:sender, "is not a participant") unless conversation&.accessible_by?(sender)
  end

  def broadcast_message
    ChatChannel.broadcast_to(conversation, { type: "message.created", message: chat_json })
  end
end
