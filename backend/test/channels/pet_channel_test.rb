require "test_helper"

class PetChannelTest < ActionCable::Channel::TestCase
  setup do
    @owner = User.create!(username: "pet_channel_owner", email: "pet_channel_owner@example.com", password: "secure-password")
    @other = User.create!(username: "pet_channel_other", email: "pet_channel_other@example.com", password: "secure-password")
    @pet = @owner.pets.create!(name: "Mochi", species: "cat-1")
  end

  test "the session owner subscribes to their pet without supplying an owner id" do
    stub_connection current_user: @owner
    subscribe
    assert subscription.confirmed?
    assert_has_stream_for @pet
    unsubscribe
    assert_no_streams
  end

  test "the owner can explicitly select their pet" do
    stub_connection current_user: @owner
    subscribe pet_id: @pet.id
    assert subscription.confirmed?
    assert_has_stream_for @pet
  end

  test "a user cannot subscribe to another user's pet" do
    stub_connection current_user: @other
    subscribe pet_id: @pet.id, owner_id: @owner.id
    assert subscription.rejected?
    assert_no_streams
  end

  test "a user without a pet is rejected even when supplying another owner" do
    stub_connection current_user: @other
    subscribe owner_id: @owner.id
    assert subscription.rejected?
    assert_no_streams
  end

  test "anonymous subscriptions are rejected" do
    stub_connection current_user: nil
    subscribe pet_id: @pet.id
    assert subscription.rejected?
    assert_no_streams
  end

  test "unknown pets are rejected" do
    stub_connection current_user: @owner
    subscribe pet_id: 0
    assert subscription.rejected?
    assert_no_streams
  end
end
