module Api
  class AvatarsController < BaseController
    before_action :require_user

    # Kept under /api so the single dev proxy rule reaches it
    DEFAULT_AVATAR = Rails.root.join("public/avatars/default.svg")

    def show
      user = User.find(params[:id])

      unless user.avatar.attached?
        return send_file DEFAULT_AVATAR, type: "image/svg+xml", disposition: "inline"
      end

      blob = user.avatar.blob
      # The URL stays stable across uploads, so revalidation is what keeps a
      # replaced avatar from being served from cache.
      return unless stale?(etag: blob.checksum, last_modified: blob.created_at, public: false)

      send_data blob.download, type: blob.content_type, disposition: "inline"
    rescue ActiveStorage::FileNotFoundError
      # The row outlived its file: an avatar uploaded before /app/storage became
      # a named volume, so a rebuild dropped the bytes..
      user.avatar.purge_later
      send_file DEFAULT_AVATAR, type: "image/svg+xml", disposition: "inline"
    end
  end
end
