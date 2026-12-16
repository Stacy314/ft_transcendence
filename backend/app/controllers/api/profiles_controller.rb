module Api
  class ProfilesController < BaseController
    before_action :require_user

    # Richer than user_json: the profile page also shows the phone number and
    # the join date, which no other endpoint needs.
    def show
      render json: { user: profile_json(current_user) }, status: :ok
    end

    def update
      if current_user.update(profile_params)
        render json: { user: user_json(current_user) }, status: :ok
      else
        render json: { errors: current_user.errors.to_hash(true) }, status: :unprocessable_entity
      end
    end

    def destroy_avatar
      current_user.avatar.purge
      render json: { user: user_json(current_user) }, status: :ok
    end

    private

    def profile_params
      params.require(:user).permit(:username, :email, :name, :telephone, :avatar)
    end

    def profile_json(user)
      user_json(user).merge(user.as_json(only: %i[telephone created_at]))
    end
  end
end
