require "test_helper"

# The whole friendship lifecycle over the API: sending, accepting, declining,
# cancelling, unfriending, and who is allowed to do which.
class ApiFriendshipsTest < ActionDispatch::IntegrationTest
  PASSWORD = "secure-password"

  test "every endpoint requires authentication" do
    get "/api/friends", as: :json
    assert_response :unauthorized

    post "/api/friends", params: { username: "nobody" }, as: :json
    assert_response :unauthorized

    patch "/api/friend_requests/1", params: { status: "accepted" }, as: :json
    assert_response :unauthorized

    delete "/api/friend_requests/1", as: :json
    assert_response :unauthorized

    delete "/api/friends/1", as: :json
    assert_response :unauthorized
  end

  test "a sent request is outgoing for the sender and incoming for the receiver" do
    alice, bob = pair

    sign_in(alice)
    post "/api/friends", params: { username: "bob" }, as: :json
    assert_response :created
    assert_equal "pending", response.parsed_body.dig("friendship", "status")
    assert_equal "bob", response.parsed_body.dig("friendship", "user", "username")

    get "/api/friends", as: :json
    assert_response :success
    assert_empty response.parsed_body["friends"]
    assert_empty response.parsed_body["incoming_requests"]
    assert_equal [ "bob" ], usernames_in(response.parsed_body["outgoing_requests"])
    assert_equal [ "pending" ], response.parsed_body["outgoing_requests"].map { |entry| entry["status"] }

    sign_in(bob)
    get "/api/friends", as: :json
    assert_empty response.parsed_body["outgoing_requests"]
    assert_equal [ "alice" ], usernames_in(response.parsed_body["incoming_requests"])
  end

  test "a request is addressed by nickname regardless of case" do
    alice, = pair

    sign_in(alice)
    post "/api/friends", params: { username: "BOB" }, as: :json
    assert_response :created
    assert_equal "bob", response.parsed_body.dig("friendship", "user", "username")
  end

  test "sending to an unknown nickname is a 404" do
    sign_in(create_user(username: "alice"))

    post "/api/friends", params: { username: "nobody_here" }, as: :json
    assert_response :not_found
    assert_equal [ "No user with that nickname." ], response.parsed_body.dig("errors", "base")
  end

  test "sending without a nickname is a 400" do
    sign_in(create_user(username: "alice"))

    post "/api/friends", params: {}, as: :json
    assert_response :bad_request
  end

  test "you cannot send a request to yourself" do
    alice = create_user(username: "alice")
    sign_in(alice)

    post "/api/friends", params: { username: "alice" }, as: :json
    assert_response :unprocessable_entity
    assert_equal [ "You cannot add yourself as a friend." ], response.parsed_body.dig("errors", "base")
  end

  test "a second request to the same person is a conflict" do
    alice, bob = pair
    send_request(from: alice, to: bob)

    post "/api/friends", params: { username: "bob" }, as: :json
    assert_response :conflict
    assert_equal 1, Friendship.count
  end

  test "requesting someone who already asked you makes you friends straight away" do
    alice, bob = pair
    send_request(from: alice, to: bob)

    # Both of them asked, so there is nothing left to accept.
    sign_in(bob)
    post "/api/friends", params: { username: "alice" }, as: :json
    assert_response :ok
    assert_equal "accepted", response.parsed_body.dig("friendship", "status")

    get "/api/friends", as: :json
    assert_equal [ "alice" ], usernames_in(response.parsed_body["friends"])
    assert_empty response.parsed_body["incoming_requests"]
    assert_equal 1, Friendship.count
  end

  test "requesting someone who is already a friend is a conflict" do
    alice, bob = pair
    accept_request(between: [ alice, bob ])

    sign_in(alice)
    post "/api/friends", params: { username: "bob" }, as: :json
    assert_response :conflict
    assert_equal [ "You are already friends." ], response.parsed_body.dig("errors", "base")
  end

  test "accepting a request puts both people in each other's friends list" do
    alice, bob = pair
    request_id = send_request(from: alice, to: bob)

    sign_in(bob)
    patch "/api/friend_requests/#{request_id}", params: { status: "accepted" }, as: :json
    assert_response :ok
    assert_equal "accepted", response.parsed_body.dig("friendship", "status")
    assert_equal "alice", response.parsed_body.dig("friendship", "user", "username")

    get "/api/friends", as: :json
    assert_equal [ "alice" ], usernames_in(response.parsed_body["friends"])
    assert_empty response.parsed_body["incoming_requests"]

    sign_in(alice)
    get "/api/friends", as: :json
    assert_equal [ "bob" ], usernames_in(response.parsed_body["friends"])
    assert_empty response.parsed_body["outgoing_requests"]
  end

  test "declining a request removes it and lets the sender ask again" do
    alice, bob = pair
    request_id = send_request(from: alice, to: bob)

    sign_in(bob)
    patch "/api/friend_requests/#{request_id}", params: { status: "rejected" }, as: :json
    assert_response :no_content
    assert_not Friendship.exists?(request_id)

    get "/api/friends", as: :json
    assert_empty response.parsed_body["incoming_requests"]

    sign_in(alice)
    post "/api/friends", params: { username: "bob" }, as: :json
    assert_response :created
  end

  test "an unknown status leaves the request untouched" do
    alice, bob = pair
    request_id = send_request(from: alice, to: bob)

    sign_in(bob)
    patch "/api/friend_requests/#{request_id}", params: { status: "whatever" }, as: :json
    assert_response :unprocessable_entity
    assert_predicate Friendship.find(request_id), :pending?
  end

  test "the sender can cancel an outgoing request" do
    alice, bob = pair
    request_id = send_request(from: alice, to: bob)

    delete "/api/friend_requests/#{request_id}", as: :json
    assert_response :no_content
    assert_not Friendship.exists?(request_id)

    sign_in(bob)
    get "/api/friends", as: :json
    assert_empty response.parsed_body["incoming_requests"]
  end

  test "only the receiver can answer a request" do
    alice, bob = pair
    carol = create_user(username: "carol")
    request_id = send_request(from: alice, to: bob)

    # The sender cannot accept their own request.
    patch "/api/friend_requests/#{request_id}", params: { status: "accepted" }, as: :json
    assert_response :not_found
    # Not ActiveRecord's lookup message: the client puts this in front of a person.
    assert_equal [ "No such friend request." ], response.parsed_body.dig("errors", "base")

    sign_in(carol)
    patch "/api/friend_requests/#{request_id}", params: { status: "accepted" }, as: :json
    assert_response :not_found

    assert_predicate Friendship.find(request_id), :pending?
  end

  test "only the sender can cancel a request" do
    alice, bob = pair
    request_id = send_request(from: alice, to: bob)

    # The receiver declines with a PATCH; cancelling is not theirs to do.
    sign_in(bob)
    delete "/api/friend_requests/#{request_id}", as: :json
    assert_response :not_found
    assert Friendship.exists?(request_id)
  end

  test "unfriending removes the friendship for both people" do
    alice, bob = pair
    friendship_id = accept_request(between: [ alice, bob ])

    sign_in(alice)
    delete "/api/friends/#{friendship_id}", as: :json
    assert_response :no_content

    get "/api/friends", as: :json
    assert_empty response.parsed_body["friends"]

    sign_in(bob)
    get "/api/friends", as: :json
    assert_empty response.parsed_body["friends"]
  end

  test "either side can unfriend" do
    alice, bob = pair
    friendship_id = accept_request(between: [ alice, bob ])

    # bob received the request, so unfriending is not limited to the sender.
    sign_in(bob)
    delete "/api/friends/#{friendship_id}", as: :json
    assert_response :no_content
  end

  test "a pending request cannot be unfriended" do
    alice, bob = pair
    request_id = send_request(from: alice, to: bob)

    delete "/api/friends/#{request_id}", as: :json
    assert_response :not_found
    assert Friendship.exists?(request_id)
  end

  test "an outsider cannot unfriend other people" do
    alice, bob = pair
    friendship_id = accept_request(between: [ alice, bob ])

    sign_in(create_user(username: "carol"))
    delete "/api/friends/#{friendship_id}", as: :json
    assert_response :not_found
    assert_equal [ "You are not friends with them." ], response.parsed_body.dig("errors", "base")
    assert Friendship.exists?(friendship_id)
  end

  test "the lists only hold this user's own friendships" do
    alice, bob = pair
    carol = create_user(username: "carol")
    dave = create_user(username: "dave")
    send_request(from: carol, to: dave)
    accept_request(between: [ alice, bob ])

    sign_in(alice)
    get "/api/friends", as: :json
    assert_equal [ "bob" ], usernames_in(response.parsed_body["friends"])
    assert_empty response.parsed_body["incoming_requests"]
    assert_empty response.parsed_body["outgoing_requests"]
  end

  test "a listed person carries their public profile and nothing private" do
    alice, bob = pair
    bob.update!(name: "Bob Builder", telephone: "555-0100")
    accept_request(between: [ alice, bob ])

    sign_in(alice)
    get "/api/friends", as: :json
    friend = response.parsed_body["friends"].first

    assert_equal bob.id, friend.dig("user", "id")
    assert_equal "Bob Builder", friend.dig("user", "name")
    assert_equal "/api/users/#{bob.id}/avatar", friend.dig("user", "avatar_url")
    assert friend["created_at"].present?
    assert_not friend["user"].key?("email")
    assert_not friend["user"].key?("telephone")
  end

  private

  def usernames_in(entries)
    entries.map { |entry| entry.dig("user", "username") }
  end

  def pair
    [ create_user(username: "alice"), create_user(username: "bob") ]
  end

  # Leaves the sender signed in: most tests continue as them.
  def send_request(from:, to:)
    sign_in(from)
    post "/api/friends", params: { username: to.username }, as: :json
    assert_response :created
    response.parsed_body.dig("friendship", "id")
  end

  # Leaves the receiver signed in.
  def accept_request(between:)
    requester, addressee = between
    request_id = send_request(from: requester, to: addressee)
    sign_in(addressee)
    patch "/api/friend_requests/#{request_id}", params: { status: "accepted" }, as: :json
    assert_response :ok
    request_id
  end

  def create_user(username:)
    User.create!(username: username, email: "#{username}@example.com", password: PASSWORD)
  end

  def sign_in(user)
    post "/api/auth/login", params: { session: { username: user.username, password: PASSWORD } }, as: :json
    assert_response :ok
    user
  end
end
