class Friendship < ApplicationRecord
  belongs_to :requester, class_name: "User", inverse_of: :sent_friend_requests
  belongs_to :addressee, class_name: "User", inverse_of: :received_friend_requests

  enum :status, { pending: "pending", accepted: "accepted" }, validate: true

  after_create_commit :broadcast_friend_request, if: :pending?

  validate :cannot_befriend_self

  scope :involving, ->(user) { where(requester: user).or(where(addressee: user)) }
  scope :between, ->(one, other) {
    where(requester: one, addressee: other).or(where(requester: other, addressee: one))
  }

  def other_user(user)
    requester_id == user.id ? addressee : requester
  end

  private

  def broadcast_friend_request
    ActionCable.server.broadcast("friendships:#{addressee_id}", {
      type: "friend_request.created",
      request_id: id,
      username: requester.username
    })
  end

  def cannot_befriend_self
    errors.add(:base, "You cannot add yourself as a friend.") if requester_id.present? && requester_id == addressee_id
  end
end
