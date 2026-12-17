module Api
  class ChatBaseController < BaseController
    before_action :require_chat_user

    private

    def require_chat_user
      render json: { errors: { base: [I18n.t("api.errors.not_authenticated")] } }, status: :unauthorized unless current_user
    end

    def cursor
      return if params[:before_id].nil?
      value = params[:before_id].to_s
      raise ActionController::ParameterMissing, :before_id unless value.match?(/\A[1-9]\d*\z/) && value.length < 19
      value.to_i
    end
  end
end
