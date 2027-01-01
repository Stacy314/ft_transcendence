module Api
  class FriendsController < BaseController
    include FriendshipResponses

    before_action :require_user

    # Everything about this user's friendships in one response: the client shows
    # the three lists as tabs and would otherwise poll three endpoints.
    def index
      friendships = Friendship.involving(current_user).includes(:requester, :addressee).order(created_at: :desc)
      accepted, pending = friendships.partition(&:accepted?)
      incoming, outgoing = pending.partition { |friendship| friendship.addressee_id == current_user.id }

      render json: {
        friends: accepted.map { |friendship| friendship_json(friendship) },
        incoming_requests: incoming.map { |friendship| friendship_json(friendship) },
        outgoing_requests: outgoing.map { |friendship| friendship_json(friendship) }
      }, status: :ok
    end

    # Sending a request. Addressed by nickname, because that is what the sender
    # typed and what a search result shows.
    def create
      addressee = User.find_by("LOWER(username) = LOWER(?)", params.require(:username))
      return render_missing(I18n.t("api.errors.user_not_found")) unless addressee

      existing = Friendship.between(current_user, addressee).first
      return render_existing(existing) if existing

      friendship = Friendship.new(requester: current_user, addressee: addressee)
      if friendship.save
        render json: { friendship: friendship_json(friendship) }, status: :created
      else
        render json: { errors: friendship.errors.to_hash(true) }, status: :unprocessable_entity
      end
    rescue ActiveRecord::RecordNotUnique
      render_conflict(I18n.t("api.errors.request_pending"))
    end

    # Unfriending. Accepted friendships only, so cancelling a request cannot
    # happen here by accident -- that is what /friend_requests is for.
    def destroy
      friendship = Friendship.accepted.involving(current_user).find_by(id: params[:id])
      return render_missing(I18n.t("api.errors.not_friends")) unless friendship

      friendship.destroy!
      head :no_content
    end

    private

    # Both of them asked, so neither has to accept: the second request is the
    # acceptance of the first.
    def render_existing(friendship)
      if friendship.pending? && friendship.addressee_id == current_user.id
        friendship.accepted!
        return render json: { friendship: friendship_json(friendship) }, status: :ok
      end

      key = friendship.accepted? ? "api.errors.already_friends" : "api.errors.request_pending"
      render_conflict(I18n.t(key))
    end
  end
end
