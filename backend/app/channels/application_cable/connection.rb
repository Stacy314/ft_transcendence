module ApplicationCable
  class Connection < ActionCable::Connection::Base
    identified_by :current_user

    def connect
      self.current_user = User.find_by(id: request.session[:user_id])
      reject_unauthorized_connection unless current_user
      @presence_token = SecureRandom.uuid
      refresh_presence
    end

    def refresh_presence
      PresenceConnection.refresh(current_user, @presence_token) if current_user && @presence_token
    end

    def disconnect
      PresenceConnection.remove(current_user, @presence_token) if current_user && @presence_token
    end
  end
end
