class ApplicationController < ActionController::Base
  # Protect state-changing requests against CSRF attacks.
  protect_from_forgery with: :exception

  # Only allow modern browsers supporting webp images, web push, badges, import maps, CSS nesting, and CSS :has.
  allow_browser versions: :modern

  # Changes to the importmap will invalidate the etag for HTML responses.
  # stale_when_importmap_changes

  private

  def current_user
    @current_user ||= User.find_by(id: session[:user_id])
  end

  def require_user
    render json: { error: "Not authenticated" }, status: :unauthorized unless current_user
  end

  def user_json(user)
    user.as_json(only: %i[id username email name])
        .merge("avatar_url" => user.avatar_url)
  end
end
