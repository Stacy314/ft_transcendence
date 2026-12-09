class User < ApplicationRecord
  has_secure_password

  has_many :pets, foreign_key: :owner_id, dependent: :destroy
  has_many :presence_connections, dependent: :delete_all

  after_update_commit :broadcast_presence, if: :saved_change_to_online?

  normalizes :email, with: ->(email) { email.strip.downcase }

  validates :username, presence: true,
                        uniqueness: { case_sensitive: false },
                        length: { minimum: 3, maximum: 20 },
                        format: { with: /\A[a-zA-Z0-9_]+\z/, message: "only letters, numbers and underscores allowed" }

  validates :email, presence: true,
                     uniqueness: true,
                     format: { with: URI::MailTo::EMAIL_REGEXP }

  validates :password, length: { minimum: 8 }, allow_nil: true

  private

  def broadcast_presence
    ActionCable.server.broadcast("presence", {
      type: "presence.changed", user_id: id, online: online, version: presence_version
    })
  end
end
