class Conversation < ApplicationRecord
  belongs_to :first_user, class_name: "User", optional: true
  belongs_to :second_user, class_name: "User", optional: true
  has_many :messages, dependent: :destroy

  validates :kind, inclusion: { in: %w[global private] }
  validate :valid_participants

  scope :visible_to, ->(user) {
    where(kind: "global").or(where(first_user_id: user.id)).or(where(second_user_id: user.id))
  }

  def self.global_conversation
    create_or_find_by!(kind: "global")
  end

  def self.between(user, other)
    first, second = [user.id, other.id].sort
    create_or_find_by!(kind: "private", first_user_id: first, second_user_id: second)
  end

  def accessible_by?(user)
    user.present? && (kind == "global" || [first_user_id, second_user_id].include?(user.id))
  end

  def chat_json
    { id: id, type: kind, participant_ids: [first_user_id, second_user_id].compact,
      participants: [first_user, second_user].compact.map { |user| user.as_json(only: %i[id username]) } }
  end

  private

  def valid_participants
    valid = if kind == "global"
      first_user_id.nil? && second_user_id.nil?
    else
      first_user_id.present? && second_user_id.present? && first_user_id < second_user_id
    end
    errors.add(:base, "Invalid conversation participants") unless valid
  end
end
