require "test_helper"

# The guarantees the table itself carries, independent of any endpoint: one row
# per pair, two different people, a known status.
class FriendshipTest < ActiveSupport::TestCase
  include ActionCable::TestHelper

  test "status starts as pending" do
    alice, bob = pair
    assert_predicate Friendship.create!(requester: alice, addressee: bob), :pending?
  end

  test "other_user is whoever is not the viewer" do
    alice, bob = pair
    friendship = Friendship.create!(requester: alice, addressee: bob)

    assert_equal bob, friendship.other_user(alice)
    assert_equal alice, friendship.other_user(bob)
  end

  test "befriending yourself is invalid" do
    alice = create_user(username: "alice")
    friendship = Friendship.new(requester: alice, addressee: alice)

    assert_not friendship.valid?
    assert_equal [ "You cannot add yourself as a friend." ], friendship.errors[:base]
  end

  test "creating a friend request notifies only the recipient stream" do
    alice, bob = pair
    assert_broadcasts("friendships:#{bob.id}", 1) do
      Friendship.create!(requester: alice, addressee: bob)
    end
  end

  test "an unknown status is invalid" do
    alice, bob = pair
    assert_not Friendship.new(requester: alice, addressee: bob, status: "blocked").valid?
  end

  # Each of the next three ends the test: a constraint violation aborts the
  # surrounding test transaction, so nothing can run after it.
  test "the database refuses a second request between the same pair" do
    alice, bob = pair
    Friendship.create!(requester: alice, addressee: bob)

    assert_raises(ActiveRecord::RecordNotUnique) { Friendship.create!(requester: alice, addressee: bob) }
  end

  test "the database refuses a mirrored request between the same pair" do
    alice, bob = pair
    Friendship.create!(requester: alice, addressee: bob)

    # The reverse row is the same friendship, so a plain unique index on the two
    # columns would not be enough.
    assert_raises(ActiveRecord::RecordNotUnique) { Friendship.create!(requester: bob, addressee: alice) }
  end

  test "the database refuses a friendship with oneself" do
    alice = create_user(username: "alice")

    assert_raises(ActiveRecord::StatementInvalid) do
      Friendship.new(requester: alice, addressee: alice).save(validate: false)
    end
  end

  private

  def pair
    [ create_user(username: "alice"), create_user(username: "bob") ]
  end

  def create_user(username:)
    User.create!(username: username, email: "#{username}@example.com", password: "secure-password")
  end
end
