require "test_helper"

# Browsing other people: the paginated user list, the nickname search and the
# public profile. What is not here on purpose: anything the owner alone may see
# (email, telephone), which ApiProfilesTest covers.
class ApiUsersTest < ActionDispatch::IntegrationTest
  PASSWORD = "secure-password"

  test "both endpoints require authentication" do
    create_user(username: "lurker")

    get "/api/users", as: :json
    assert_response :unauthorized

    get "/api/users/lurker", as: :json
    assert_response :unauthorized
  end

  test "index lists users alphabetically with pagination metadata" do
    %w[carol alice bob].each { |name| create_user(username: name) }
    sign_in(create_user(username: "viewer"))

    get "/api/users", as: :json
    assert_response :success

    body = response.parsed_body
    assert_equal %w[alice bob carol], body["users"].map { |user| user["username"] }
    assert_equal({ "page" => 1, "per_page" => 30, "total" => 3, "total_pages" => 1 }, body["meta"])
  end

  test "index pages through the results" do
    %w[alice bob carol].each { |name| create_user(username: name) }
    sign_in(create_user(username: "zeta"))

    get "/api/users", params: { per_page: 2 }, as: :json
    assert_equal %w[alice bob], response.parsed_body["users"].map { |user| user["username"] }
    assert_equal({ "page" => 1, "per_page" => 2, "total" => 3, "total_pages" => 2 }, response.parsed_body["meta"])

    get "/api/users", params: { page: 2, per_page: 2 }, as: :json
    assert_equal %w[carol], response.parsed_body["users"].map { |user| user["username"] }
    assert_equal 2, response.parsed_body.dig("meta", "page")

    # Past the end: an empty page, not an error.
    get "/api/users", params: { page: 99, per_page: 2 }, as: :json
    assert_response :success
    assert_empty response.parsed_body["users"]
  end

  test "index clamps the page size and ignores nonsense paging params" do
    sign_in(create_user(username: "clamper"))

    get "/api/users", params: { per_page: 10_000 }, as: :json
    assert_equal Api::UsersController::MAX_PER_PAGE, response.parsed_body.dig("meta", "per_page")

    get "/api/users", params: { per_page: 0, page: -5 }, as: :json
    assert_equal Api::UsersController::DEFAULT_PER_PAGE, response.parsed_body.dig("meta", "per_page")
    assert_equal 1, response.parsed_body.dig("meta", "page")
  end

  test "index searches by nickname, partially and regardless of case" do
    create_user(username: "AliceWonder")
    create_user(username: "malice_in_chains")
    create_user(username: "bob")
    sign_in(create_user(username: "searcher"))

    get "/api/users", params: { q: "alice" }, as: :json
    assert_response :success
    assert_equal %w[AliceWonder malice_in_chains],
                 response.parsed_body["users"].map { |user| user["username"] }.sort_by(&:downcase)
    assert_equal 2, response.parsed_body.dig("meta", "total")
  end

  test "index can return prefix matches for username suggestions" do
    sign_in(create_user(username: "searcher"))
    create_user(username: "alice")
    create_user(username: "alex")
    create_user(username: "malice")

    get "/api/users", params: { q: "AL", prefix: true, per_page: 5 }, as: :json

    assert_response :ok
    assert_equal %w[alex alice], response.parsed_body.fetch("users").map { |user| user.fetch("username") }
  end

  test "the signed in user is never part of the list or the search results" do
    me = create_user(username: "alice_me")
    create_user(username: "alice_other")
    sign_in(me)

    get "/api/users", as: :json
    assert_equal %w[alice_other], response.parsed_body["users"].map { |user| user["username"] }

    get "/api/users", params: { q: "alice" }, as: :json
    assert_equal %w[alice_other], response.parsed_body["users"].map { |user| user["username"] }
    assert_equal 1, response.parsed_body.dig("meta", "total")

    # Own profile stays reachable by nickname, it is only the listing that hides it.
    get "/api/users/alice_me", as: :json
    assert_response :success
  end

  test "a search term made of LIKE wildcards matches nothing" do
    create_user(username: "alice")
    sign_in(create_user(username: "sneaky"))

    # Unescaped, both of these match every row in the table.
    get "/api/users", params: { q: "%" }, as: :json
    assert_empty response.parsed_body["users"]

    get "/api/users", params: { q: "_" }, as: :json
    assert_empty response.parsed_body["users"]
  end

  test "show returns the public profile by nickname, case-insensitively" do
    user = create_user(username: "Shown", name: "Shown User", telephone: "555-0100")
    sign_in(create_user(username: "viewer"))

    get "/api/users/shown", as: :json
    assert_response :success

    profile = response.parsed_body["user"]
    assert_equal user.id, profile["id"]
    assert_equal "Shown", profile["username"]
    assert_equal "Shown User", profile["name"]
    assert_equal "/api/users/#{user.id}/avatar", profile["avatar_url"]
    assert profile["created_at"].present?
  end

  test "the public profile never exposes the owner's private fields" do
    create_user(username: "private_one", telephone: "555-0199")
    sign_in(create_user(username: "nosy"))

    get "/api/users/private_one", as: :json
    assert_response :success

    profile = response.parsed_body["user"]
    assert_not profile.key?("email")
    assert_not profile.key?("telephone")
    assert_not profile.key?("password_digest")
  end

  test "show is 404 for an unknown nickname" do
    sign_in(create_user(username: "viewer"))

    get "/api/users/nobody_here", as: :json
    assert_response :not_found
  end

  private

  def create_user(username:, name: "Test User", telephone: nil)
    User.create!(
      username: username,
      email: "#{username.downcase}@example.com",
      password: PASSWORD,
      name: name,
      telephone: telephone
    )
  end

  def sign_in(user)
    post "/api/auth/login", params: { session: { username: user.username, password: PASSWORD } }, as: :json
    assert_response :ok
    user
  end
end
