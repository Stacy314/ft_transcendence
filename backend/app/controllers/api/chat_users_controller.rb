module Api
  class ChatUsersController < ChatBaseController
    def index
      query = params[:q].to_s.strip.first(20)
      users = User.where.not(id: current_user.id)
      users = users.where("username ILIKE ?", "%#{User.sanitize_sql_like(query)}%") if query.present?
      render json: { users: users.order(:username, :id).limit(30).as_json(only: %i[id username]) }
    end
  end
end
