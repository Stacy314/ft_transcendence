class CreateFriendships < ActiveRecord::Migration[8.1]
  def change
    create_table :friendships do |t|
      t.references :requester, null: false, foreign_key: { to_table: :users }
      t.references :addressee, null: false, foreign_key: { to_table: :users }
      t.string :status, null: false, default: "pending"

      t.timestamps
    end

    # One row per pair of people, whichever of the two asked first. A plain
    # unique index on (requester_id, addressee_id) would still let the mirrored
    # row through, so the pair is normalised inside the index instead.
    add_index :friendships,
              "LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id)",
              unique: true,
              name: "index_friendships_on_user_pair"

    add_check_constraint :friendships, "requester_id <> addressee_id", name: "friendship_between_two_people"
    add_check_constraint :friendships, "status IN ('pending', 'accepted')", name: "valid_friendship_status"
  end
end
