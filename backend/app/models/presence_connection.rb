class PresenceConnection < ApplicationRecord
  LEASE_DURATION = 2.minutes

  belongs_to :user
  validates :token, :expires_at, presence: true

  def self.refresh(user, token)
    user.with_lock do
      where(user: user).where("expires_at <= ?", Time.current).delete_all
      lease = find_or_initialize_by(user: user, token: token)
      lease.update!(expires_at: LEASE_DURATION.from_now)
      update_status(user, true)
    end
  end

  def self.remove(user, token)
    user.with_lock do
      where(user: user, token: token).delete_all
      prune_and_update(user)
    end
  end

  def self.expire_stale!
    # Batches avoid loading the entire connection table during cleanup.
    User.where(id: where("expires_at <= ?", Time.current).select(:user_id)).find_each do |user|
      user.with_lock { prune_and_update(user) }
    end
  end

  def self.prune_and_update(user)
    where(user: user).where("expires_at <= ?", Time.current).delete_all
    update_status(user, where(user: user).exists?)
  end
  private_class_method :prune_and_update

  def self.update_status(user, online)
    return if user.online == online
    user.update!(online: online, presence_version: user.presence_version + 1)
  end
  private_class_method :update_status
end
