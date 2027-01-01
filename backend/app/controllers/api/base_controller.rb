module Api
  class BaseController < ApplicationController
    # Rails searches handlers in reverse order: keep the fallback first.
    rescue_from StandardError, with: :render_internal_error
    rescue_from ActiveRecord::RecordNotFound, with: :render_not_found
    rescue_from ActiveRecord::RecordInvalid, with: :render_unprocessable
    rescue_from ActionController::ParameterMissing, with: :render_bad_request
    rescue_from ActionController::InvalidAuthenticityToken, with: :render_invalid_csrf
    rescue_from ActionDispatch::Http::Parameters::ParseError, with: :render_bad_request

    private

    def require_user
      render json: { errors: { base: [I18n.t("api.errors.not_authenticated")] } }, status: :unauthorized unless current_user
    end

    def render_invalid_csrf(_exception)
      render json: { errors: { base: [I18n.t("api.errors.invalid_csrf_token")] }, code: "invalid_csrf_token" },
             status: :unprocessable_entity
    end

    def render_not_found(exception)
      render json: { errors: { base: [I18n.t("api.errors.not_found")] } }, status: :not_found
    end

    def render_unprocessable(exception)
      render json: { errors: exception.record.errors.to_hash(true) }, status: :unprocessable_entity
    end

    def render_bad_request(exception)
      message = if exception.is_a?(ActionController::ParameterMissing)
                  I18n.t("api.errors.missing_parameter", parameter: exception.param)
                else
                  I18n.t("api.errors.bad_request")
                end
      render json: { errors: { base: [message] } }, status: :bad_request
    end

    def render_internal_error(exception)
      Rails.logger.error("#{exception.class}: #{exception.message}\n#{exception.backtrace&.first(10)&.join("\n")}")
      message = Rails.env.local? ? exception.message : I18n.t("api.errors.internal_server_error")
      render json: { errors: { base: [message] } }, status: :internal_server_error
    end
  end
end
