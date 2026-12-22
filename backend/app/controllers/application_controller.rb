class ApplicationController < ActionController::Base

  # Protect state-changing requests against CSRF attacks.
  protect_from_forgery with: :exception

  # Only allow modern browsers supporting webp images, web push, badges, import maps, CSS nesting, and CSS :has.
  allow_browser versions: :modern

  # Changes to the importmap will invalidate the etag for HTML responses.
  # stale_when_importmap_changes

  private

  def process_action(*args)
    I18n.with_locale(request_locale) do
      super
    end
  end

  def request_locale
    language = request.headers["Accept-Language"]
                      .to_s
                      .split(/[,;-]/)
                      .first
                      &.strip
                      &.downcase

    I18n.available_locales.find do |supported|
      supported.to_s == language
    end || I18n.default_locale
  end

  def current_user
    @current_user ||= User.find_by(id: session[:user_id])
  end

  def user_json(user)
    user.as_json(only: %i[id username email name])
        .merge("avatar_url" => user.avatar_url)
  end

  # What anyone signed in may see about someone else.
  # Email and telephone belong to the owner's own profile only.
  def public_user_json(user)
    user.as_json(only: %i[id username name created_at])
        .merge("avatar_url" => user.avatar_url)
  end
end
