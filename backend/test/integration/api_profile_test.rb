require "test_helper"

class ApiProfileTest < ActionDispatch::IntegrationTest
  PASSWORD = "secure-password"

  test "profile endpoints require authentication" do
    user = create_user(username: "anon_probe")

    get "/api/profile"
    assert_response :unauthorized

    patch "/api/profile", params: { user: { name: "Nobody" } }
    assert_response :unauthorized

    delete "/api/profile/avatar"
    assert_response :unauthorized

    get "/api/users/#{user.id}/avatar"
    assert_response :unauthorized
  end

  test "show returns the profile and an avatar url that serves the default image" do
    user = create_user(username: "shower", name: "Show Er", telephone: "123-456")
    sign_in(user)

    get "/api/profile"
    assert_response :success

    profile = response.parsed_body["user"]
    assert_equal user.id, profile["id"]
    assert_equal "shower", profile["username"]
    assert_equal "Show Er", profile["name"]
    assert_equal "123-456", profile["telephone"]
    assert_equal "/api/users/#{user.id}/avatar", profile["avatar_url"]

    get profile["avatar_url"]
    assert_response :success
    assert_equal "image/svg+xml", response.media_type
  end

  test "update changes name, telephone and username" do
    user = create_user(username: "renamer")
    sign_in(user)

    patch "/api/profile", params: { user: { name: "New Name", telephone: "555-000", username: "renamed" } }
    assert_response :success

    profile = response.parsed_body["user"]
    assert_equal "New Name", profile["name"]
    assert_equal "555-000", profile["telephone"]
    assert_equal "renamed", profile["username"]
    assert_equal "renamed", user.reload.username
  end

  test "update rejects an invalid username and keeps the old one" do
    user = create_user(username: "keeper")
    sign_in(user)

    patch "/api/profile", params: { user: { username: "no spaces" } }
    assert_response :unprocessable_entity
    assert response.parsed_body.dig("errors", "username").present?
    assert_equal "keeper", user.reload.username
  end

  test "uploading an avatar attaches it and serves it back" do
    user = create_user(username: "uploader")
    sign_in(user)

    patch "/api/profile", params: { user: { avatar: fixture_file_upload("avatar.png", "image/png") } }
    assert_response :success
    assert user.reload.avatar.attached?

    get response.parsed_body.dig("user", "avatar_url")
    assert_response :success
    assert_equal "image/png", response.media_type
    assert_equal file_fixture("avatar.png").binread, response.body
  end

  test "an avatar that is not really an image is rejected" do
    user = create_user(username: "liar")
    sign_in(user)

    # Text file sent with an image content type: the declared type is a lie,
    # and Active Storage identifies the real one from the bytes.
    patch "/api/profile", params: { user: { avatar: fixture_file_upload("not_an_image.txt", "image/png") } }
    assert_response :unprocessable_entity
    assert response.parsed_body.dig("errors", "avatar").present?
    assert_not user.reload.avatar.attached?
  end

  test "an avatar over the size limit is rejected" do
    user = create_user(username: "hoarder")
    sign_in(user)

    oversized = Tempfile.new([ "huge", ".png" ], binmode: true)
    # Real PNG header so only the size check can fail.
    oversized.write(file_fixture("avatar.png").binread)
    oversized.write("\0" * User::AVATAR_MAX_BYTES)
    oversized.rewind

    patch "/api/profile", params: {
      user: { avatar: Rack::Test::UploadedFile.new(oversized.path, "image/png") }
    }

    assert_response :unprocessable_entity
    assert_match(/2 MB/, response.parsed_body.dig("errors", "avatar").to_s)
    assert_not user.reload.avatar.attached?
  ensure
    oversized&.close!
  end

  test "deleting the avatar falls back to the default image" do
    user = create_user(username: "resetter")
    sign_in(user)

    patch "/api/profile", params: { user: { avatar: fixture_file_upload("avatar.png", "image/png") } }
    assert_response :success

    delete "/api/profile/avatar"
    assert_response :success
    assert_not user.reload.avatar.attached?

    get "/api/users/#{user.id}/avatar"
    assert_response :success
    assert_equal "image/svg+xml", response.media_type
  end

  test "a signed in user can fetch another user's avatar" do
    viewer = create_user(username: "viewer")
    other = create_user(username: "other_one")
    other.avatar.attach(io: file_fixture("avatar.png").open, filename: "avatar.png", content_type: "image/png")

    sign_in(viewer)

    get "/api/users/#{other.id}/avatar"
    assert_response :success
    assert_equal "image/png", response.media_type

    get "/api/users/#{other.id + 10_000}/avatar"
    assert_response :not_found
  end

  private

  def create_user(username:, name: "Test User", telephone: nil)
    User.create!(
      username: username,
      email: "#{username}@example.com",
      password: PASSWORD,
      name: name,
      telephone: telephone
    )
  end

  def sign_in(user)
    post "/api/session", params: { username: user.username, password: PASSWORD }
    assert_response :created
  end
end
