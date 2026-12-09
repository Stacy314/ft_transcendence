require "test_helper"

class ApiChatTest < ActionDispatch::IntegrationTest
  include ActionCable::TestHelper

  setup do
    @alice = User.create!(username: "chat_alice", email: "chat_alice@example.com", password: "secure-password")
    @bob = User.create!(username: "chat_bob", email: "chat_bob@example.com", password: "secure-password")
    @outsider = User.create!(username: "chat_outsider", email: "chat_outsider@example.com", password: "secure-password")
    @private = Conversation.between(@alice, @bob)
  end

  test "chat endpoints require authentication" do
    get "/api/conversations", as: :json
    assert_response :unauthorized
    get "/api/conversations/#{@private.id}/messages", as: :json
    assert_response :unauthorized
    post "/api/conversations", params: { conversation: { user_id: @bob.id } }, as: :json
    assert_response :unauthorized
    assert_no_difference "Message.count" do
      post "/api/conversations/#{@private.id}/messages", params: { message: { text: "No" } }, as: :json
    end
    assert_response :unauthorized
  end

  test "conversation list includes global and own private conversations only" do
    hidden = Conversation.between(@bob, @outsider)
    sign_in(@alice)
    get "/api/conversations", as: :json
    assert_response :ok
    entries = response.parsed_body.fetch("conversations")
    assert_includes entries.map { |c| c["id"] }, @private.id
    assert_not_includes entries.map { |c| c["id"] }, hidden.id
    assert_equal 1, entries.count { |c| c["type"] == "global" }
  end

  test "chat user search requires login and only returns public identities" do
    get "/api/chat/users", as: :json
    assert_response :unauthorized
    sign_in(@alice)
    get "/api/chat/users", params: { q: "CHAT_B" }, as: :json
    assert_response :ok
    assert_equal [{ "id" => @bob.id, "username" => @bob.username }], response.parsed_body.fetch("users")
    get "/api/chat/users", as: :json
    assert_not_includes response.parsed_body.fetch("users").map { |user| user["id"] }, @alice.id
  end

  test "starting a private conversation reuses the same pair in either direction" do
    sign_in(@bob)
    assert_no_difference "Conversation.count" do
      post "/api/conversations", params: { conversation: { user_id: @alice.id } }, as: :json
    end
    assert_response :ok
    assert_equal @private.id, response.parsed_body.dig("conversation", "id")

    assert_difference "Conversation.count", 1 do
      post "/api/conversations", params: { conversation: { user_id: @outsider.id } }, as: :json
    end
    assert_response :ok
  end

  test "self conversations and nonexistent recipients are rejected" do
    sign_in(@alice)
    assert_no_difference "Conversation.count" do
      post "/api/conversations", params: { conversation: { user_id: @alice.id } }, as: :json
    end
    assert_response :unprocessable_entity
    post "/api/conversations", params: { conversation: { user_id: 0 } }, as: :json
    assert_response :not_found
  end

  test "saving a message uses the session sender and broadcasts the saved message" do
    sign_in(@alice)
    stream = ChatChannel.broadcasting_for(@private)
    assert_broadcasts stream, 1 do
      assert_difference "Message.count", 1 do
        post "/api/conversations/#{@private.id}/messages", params: {
          message: { text: " Hello Bob ", sender_id: @outsider.id, conversation_id: 0 }
        }, as: :json
      end
    end
    assert_response :created
    saved = Message.find(response.parsed_body.dig("message", "id"))
    assert_equal @alice, saved.sender
    assert_equal @private, saved.conversation
    assert_equal "Hello Bob", saved.body
    assert_equal saved.chat_json.stringify_keys, response.parsed_body.fetch("message")
    assert_broadcast_on stream, { type: "message.created", message: saved.chat_json }

    # History remains available in a different authenticated browser session.
    browser = open_session
    browser.post "/api/auth/login", params: { session: { username: @bob.username, password: "secure-password" } }
    browser.get "/api/conversations/#{@private.id}/messages", as: :json
    assert_equal saved.id, browser.response.parsed_body.fetch("messages").first.fetch("id")
  end

  test "outsiders cannot read write or enumerate private messages" do
    sign_in(@outsider)
    get "/api/conversations/#{@private.id}/messages", as: :json
    assert_response :not_found
    assert_no_broadcasts ChatChannel.broadcasting_for(@private) do
      assert_no_difference "Message.count" do
        post "/api/conversations/#{@private.id}/messages", params: { message: { text: "Intrusion" } }, as: :json
      end
    end
    assert_response :not_found
  end

  test "invalid messages are neither saved nor broadcast" do
    sign_in(@alice)
    ["  \n ", "x" * 2001].each do |text|
      assert_no_broadcasts ChatChannel.broadcasting_for(@private) do
        assert_no_difference "Message.count" do
          post "/api/conversations/#{@private.id}/messages", params: { message: { text: text } }, as: :json
        end
      end
      assert_response :unprocessable_entity
      assert_kind_of Array, response.parsed_body.dig("errors", "body")
    end
  end

  test "history returns the newest fifty in ascending order with an older page cursor" do
    records = 51.times.map { |i| @private.messages.create!(sender: @alice, body: "Message #{i}") }
    sign_in(@bob)
    get "/api/conversations/#{@private.id}/messages", as: :json
    assert_response :ok
    assert_equal records.last(50).map(&:id), response.parsed_body.fetch("messages").map { |m| m["id"] }
    cursor = response.parsed_body.fetch("next_before_id")
    get "/api/conversations/#{@private.id}/messages", params: { before_id: cursor }, as: :json
    assert_equal [records.first.id], response.parsed_body.fetch("messages").map { |m| m["id"] }
    assert_nil response.parsed_body["next_before_id"]
    get "/api/conversations/#{@private.id}/messages", params: { before_id: "invalid" }, as: :json
    assert_response :bad_request
  end

  test "global messages are shared between authenticated users" do
    global = Conversation.global_conversation
    global.messages.create!(sender: @outsider, body: "Hello everyone")
    sign_in(@alice)
    get "/api/conversations/#{global.id}/messages", as: :json
    assert_response :ok
    assert_equal "Hello everyone", response.parsed_body.fetch("messages").first["text"]
  end

  test "message writes keep CSRF protection" do
    sign_in(@alice)
    previous_setting = ActionController::Base.allow_forgery_protection
    ActionController::Base.allow_forgery_protection = true
    assert_no_difference "Message.count" do
      post "/api/conversations/#{@private.id}/messages", params: { message: { text: "No token" } }, as: :json
    end
    assert_response :unprocessable_entity
    assert_equal "invalid_csrf_token", response.parsed_body["code"]
    get "/api/csrf", as: :json
    post "/api/conversations/#{@private.id}/messages", params: { message: { text: "With token" } },
         headers: { "X-CSRF-Token" => response.parsed_body.fetch("csrf_token") }, as: :json
    assert_response :created
  ensure
    ActionController::Base.allow_forgery_protection = previous_setting
  end

  private

  def sign_in(user)
    post "/api/auth/login", params: { session: { username: user.username, password: "secure-password" } }, as: :json
    assert_response :ok
  end
end
