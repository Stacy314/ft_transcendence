module Api
  class FriendRequestsController < BaseController
    include FriendshipResponses

    before_action :require_user

    # Answering an incoming request. Scoped to the requests this user received,
    # so someone else's request is a miss rather than a hint that it exists.
    def update
      friendship = current_user.received_friend_requests.pending.find_by(id: params[:id])
      return render_missing(I18n.t("api.errors.request_not_found")) unless friendship

      case params[:status]
      when "accepted"
        friendship.accepted!
        render json: { friendship: friendship_json(friendship) }, status: :ok
      when "rejected"
        friendship.destroy!
        head :no_content
      else
        render json: { errors: { status: [ I18n.t("api.errors.invalid_request_status") ] } }, status: :unprocessable_entity
      end
    end

    # Taking back an outgoing request: only the person who asked may withdraw it.
    def destroy
      friendship = current_user.sent_friend_requests.pending.find_by(id: params[:id])
      return render_missing(I18n.t("api.errors.request_not_found")) unless friendship

      friendship.destroy!
      head :no_content
    end
  end
end
