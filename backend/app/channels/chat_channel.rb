class ChatChannel < ApplicationCable::Channel
  def subscribed
    conversation = Conversation.visible_to(current_user).find_by(id: params[:conversation_id]) if current_user
    if conversation
      stream_for conversation
    else
      reject
    end
  end
end
