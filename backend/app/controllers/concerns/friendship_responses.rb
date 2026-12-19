module FriendshipResponses
  extend ActiveSupport::Concern

  private

  def friendship_json(friendship)
    friendship.as_json(only: %i[ id status created_at ])
              .merge("user" => public_user_json(friendship.other_user(current_user)))
  end

  def render_missing(message)
    render json: { errors: { base: [ message ] } }, status: :not_found
  end

  def render_conflict(message)
    render json: { errors: { base: [ message ] } }, status: :conflict
  end
end
