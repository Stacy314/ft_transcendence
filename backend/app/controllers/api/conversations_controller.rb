module Api
  class ConversationsController < ChatBaseController
    def index
      Conversation.global_conversation
      conversations = Conversation.visible_to(current_user).includes(:first_user, :second_user).order(id: :desc)
      conversations = conversations.where("id < ?", cursor) if cursor
      page = conversations.limit(31).to_a
      has_more = page.length > 30
      page = page.first(30)
      render json: { conversations: page.map(&:chat_json), next_before_id: has_more ? page.last.id : nil }
    end

    def create
      attributes = params.require(:conversation).permit(:user_id)
      other = User.find(attributes[:user_id])
      if other.id == current_user.id
        return render json: { errors: { base: ["Cannot start a conversation with yourself"] } },
                      status: :unprocessable_entity
      end
      conversation = Conversation.between(current_user, other)
      render json: { conversation: conversation.chat_json }, status: :ok
    end

  end
end
