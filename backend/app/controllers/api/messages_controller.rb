module Api
  class MessagesController < ChatBaseController
    before_action :find_conversation

    def index
      messages = @conversation.messages.includes(:sender).order(id: :desc)
      messages = messages.where("id < ?", cursor) if cursor
      page = messages.limit(51).to_a
      has_more = page.length > 50
      page = page.first(50)
      render json: { messages: page.reverse.map(&:chat_json), next_before_id: has_more ? page.last.id : nil }
    end

    def create
      # Ownership comes exclusively from the authenticated session.
      attributes = params.require(:message).permit(:text)
      message = @conversation.messages.create!(sender: current_user, body: attributes[:text])
      render json: { message: message.chat_json }, status: :created
    end

    private

    def find_conversation
      @conversation = Conversation.visible_to(current_user).find(params[:conversation_id])
    end
  end
end
