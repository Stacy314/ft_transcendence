class User < ApplicationRecord
  AVATAR_CONTENT_TYPES = %w[image/png image/jpeg image/webp].freeze
  AVATAR_MAX_BYTES = 2.megabytes

  has_secure_password

  has_many :pets, foreign_key: :owner_id, dependent: :destroy
  has_many :presence_connections, dependent: :delete_all

  # Both directions of the same table: a friendship is stored once, under the
  # person who asked.
  has_many :sent_friend_requests, class_name: "Friendship", foreign_key: :requester_id,
                                  dependent: :destroy, inverse_of: :requester
  has_many :received_friend_requests, class_name: "Friendship", foreign_key: :addressee_id,
                                      dependent: :destroy, inverse_of: :addressee

  has_one_attached :avatar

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

  validate :avatar_must_be_a_supported_image

  # Always a usable URL
  def avatar_url
    Rails.application.routes.url_helpers.api_user_avatar_path(id)
  end

  private

  def broadcast_presence
    ActionCable.server.broadcast("presence", {
      type: "presence.changed", user_id: id, online: online, version: presence_version
    })
  end

  # Only a new upload is checked. Clearing the avatar (user[avatar] = null, or
  # an empty file field) records a delete instead
  def avatar_must_be_a_supported_image
    change = attachment_changes["avatar"]
    return unless change.is_a?(ActiveStorage::Attached::Changes::CreateOne)

    if change.blob.byte_size > AVATAR_MAX_BYTES
      errors.add(:avatar, "must be smaller than #{AVATAR_MAX_BYTES / 1.megabyte} MB")
      return
    end

    unless AVATAR_CONTENT_TYPES.include?(uploaded_avatar_content_type(change))
      errors.add(:avatar, "must be a PNG, JPEG or WebP image")
    end
  end

  # The content type the client declares is not evidence: Marcel falls back to
  # it whenever the bytes carry no signature of their own, which is exactly the
  # case for a text file sent as image/png. So read the bytes and ignore the
  # declaration. Every format we accept has a magic signature.
  def uploaded_avatar_content_type(change)
    attachable = change.attachable

    io =
      if attachable.respond_to?(:tempfile)
        attachable.tempfile
      elsif attachable.is_a?(Hash)
        attachable[:io]
      end

    # A direct upload attaches a blob that is already stored, so there is no
    # io at hand and the bytes have to be read back from the service.
    return change.blob.open { |file| Marcel::MimeType.for(file) } if io.nil?

    io.rewind
    # Rewound again so the pending upload itself still reads from the start.
    Marcel::MimeType.for(io).tap { io.rewind }
  end
end
