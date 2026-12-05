module Api
  class ProfilesController < ApplicationController
    before_action :require_user

    def show
      render json: { user: profile_json(current_user) }
    end

    def update
      if current_user.update(profile_params)
        render json: { user: profile_json(current_user) }
      else
        render json: { errors: current_user.errors.to_hash(true) }, status: :unprocessable_entity
      end
    end

    def destroy_avatar
      current_user.avatar.purge
      render json: { user: profile_json(current_user) }
    end

    private

    def profile_params
      params.require(:user).permit(:name, :telephone, :username, :avatar)
    end

    def profile_json(user)
      user_json(user).merge(user.as_json(only: %i[telephone created_at]))
    end
  end
end
