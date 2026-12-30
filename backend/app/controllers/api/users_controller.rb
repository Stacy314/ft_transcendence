module Api
  class UsersController < BaseController
    before_action :require_user

    DEFAULT_PER_PAGE = 30
    # A page size the client picks must still be bounded, otherwise ?per_page=100000
    # turns one request into a full table scan plus a huge response body.
    MAX_PER_PAGE = 50

    def index
      # Yourself is never a search result: the list exists to find other people.
      scope = User.where.not(id: current_user.id).order(:username)
      if params[:q].present?
        term = escape_like(params[:q])
        pattern = ActiveModel::Type::Boolean.new.cast(params[:prefix]) ? "#{term}%" : "%#{term}%"
        scope = scope.where("username ILIKE ?", pattern)
      end

      total = scope.count
      users = scope.limit(per_page).offset((page - 1) * per_page)

      render json: {
        users: users.map { |user| public_user_json(user) },
        meta: {
          page: page,
          per_page: per_page,
          total: total,
          total_pages: total.zero? ? 0 : (total.to_f / per_page).ceil
        }
      }, status: :ok
    end

    # Looked up by username, not id: the profile page is reached from a search
    # result, where the nickname is what the user typed and what the URL shows.
    def show
      user = User.find_by!("LOWER(username) = LOWER(?)", params[:username])
      render json: { user: public_user_json(user) }, status: :ok
    end

    private

    def page
      @page ||= [ params[:page].to_i, 1 ].max
    end

    def per_page
      @per_page ||= begin
        requested = params[:per_page].to_i
        requested.positive? ? [ requested, MAX_PER_PAGE ].min : DEFAULT_PER_PAGE
      end
    end

    # Without this a search for "%" or "_" matches every user, because both are
    # LIKE wildcards rather than the characters the user typed.
    def escape_like(term)
      ActiveRecord::Base.sanitize_sql_like(term.to_s)
    end
  end
end
