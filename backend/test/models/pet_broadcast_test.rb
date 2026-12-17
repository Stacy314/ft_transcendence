require "test_helper"

class PetBroadcastTest < ActiveSupport::TestCase
  include ActionCable::TestHelper

  setup do
    @owner = User.create!(username: "pet_broadcast", email: "pet_broadcast@example.com", password: "secure-password")
    @pet = @owner.pets.create!(name: "Mochi", species: "cat-1")
    @stream = PetChannel.broadcasting_for(@pet)
  end

  test "creating a pet broadcasts its initial saved snapshot" do
    pet = nil
    Pet.transaction(requires_new: true) do
      pet = @owner.pets.create!(name: "New", species: "cat-2")
    end
    assert_broadcast_on PetChannel.broadcasting_for(pet), { type: "pet.updated", pet: pet.client_json }
  end

  test "saved stat updates broadcast the public pet data to its own stream" do
    other_owner = User.create!(username: "pet_other", email: "pet_other@example.com", password: "secure-password")
    other_pet = other_owner.pets.create!(name: "Other", species: "cat-2")
    assert_no_broadcasts PetChannel.broadcasting_for(other_pet) do
      assert_broadcasts @stream, 1 do
        @pet.update!(health: 85, hunger: 40, energy: 55)
      end
    end
    assert_broadcast_on @stream, { type: "pet.updated", pet: @pet.client_json }
    assert_equal %w[cooldowns created_at energy health hunger id name owner_id species], @pet.client_json.keys.sort
  end

  test "a rolled back stat change does not broadcast" do
    assert_no_broadcasts @stream do
      Pet.transaction(requires_new: true) do
        @pet.update!(hunger: 20)
        raise ActiveRecord::Rollback
      end
    end
    assert_equal 70, @pet.reload.hunger
  end

  test "invalid updates do not broadcast" do
    assert_no_broadcasts @stream do
      assert_not @pet.update(health: -1)
    end
  end

  test "read time decay does not broadcast but saved decay does" do
    travel 5.minutes do
      assert_no_broadcasts @stream do
        @pet.apply_decay
      end
      @pet.reload
      assert_broadcasts @stream, 1 do
        @owner.with_lock { @pet.apply_decay! }
      end
    end
  end
end
