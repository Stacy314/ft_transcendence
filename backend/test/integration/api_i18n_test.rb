require "test_helper"

class ApiI18nTest < ActionDispatch::IntegrationTest
  {
    "en" => "Not authenticated",
    "et" => "Kasutaja ei ole sisse logitud",
    "de" => "Du bist nicht angemeldet.",
    "uk" => "Ви не ввійшли в систему."
  }.each do |language, expected|
    test "profile authentication error in #{language}" do
      get "/api/profile", headers: { "Accept-Language" => language }, as: :json

      assert_response :unauthorized
      assert_equal [expected], response.parsed_body.dig("errors", "base")
    end
  end

  test "unsupported language falls back to English" do
    get "/api/profile", headers: { "Accept-Language" => "fr" }, as: :json

    assert_response :unauthorized
    assert_equal ["Not authenticated"], response.parsed_body.dig("errors", "base")
  end

  test "a regional locale applies only to its own request" do
    original_locale = I18n.locale
    get "/api/profile", headers: { "Accept-Language" => "de-DE" }, as: :json
    assert_response :unauthorized
    assert_equal ["Du bist nicht angemeldet."], response.parsed_body.dig("errors", "base")
    assert_equal original_locale, I18n.locale

    get "/api/profile", as: :json
    assert_response :unauthorized
    assert_equal ["Not authenticated"], response.parsed_body.dig("errors", "base")
  end

  test "signup translates both the username label and its validation message" do
    post "/api/auth/signup",
         params: { user: { username: "invalid!", email: "i18n@example.com", password: "secure-password" } },
         headers: { "Accept-Language" => "et" }, as: :json

    assert_response :unprocessable_entity
    assert_equal ["Kasutajanimi – lubatud on ainult ladina tähed, numbrid ja alakriipsud"],
                 response.parsed_body.dig("errors", "username")
  end

  test "missing CSRF token returns a translated message and keeps the error code" do
    previous_setting = ActionController::Base.allow_forgery_protection
    ActionController::Base.allow_forgery_protection = true

    post "/api/auth/login", params: { session: { username: "csrf_test", password: "incorrect" } },
         headers: { "Accept-Language" => "et" }, as: :json

    assert_response :unprocessable_entity
    assert_equal ["Kehtetu CSRF-tõend"], response.parsed_body.dig("errors", "base")
    assert_equal "invalid_csrf_token", response.parsed_body["code"]
  ensure
    ActionController::Base.allow_forgery_protection = previous_setting
  end
end
