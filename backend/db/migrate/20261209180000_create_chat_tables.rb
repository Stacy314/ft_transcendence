class CreateChatTables < ActiveRecord::Migration[8.1]
  def change
    create_table :conversations do |t|
      t.string :kind, null: false
      t.references :first_user, foreign_key: { to_table: :users }
      t.references :second_user, foreign_key: { to_table: :users }
      t.timestamps
    end
    add_check_constraint :conversations,
      "(kind = 'global' AND first_user_id IS NULL AND second_user_id IS NULL) OR " \
      "(kind = 'private' AND first_user_id IS NOT NULL AND second_user_id IS NOT NULL AND first_user_id < second_user_id)",
      name: "valid_conversation_participants"
    add_index :conversations, :kind, unique: true, where: "kind = 'global'",
              name: "one_global_conversation"
    add_index :conversations, %i[first_user_id second_user_id], unique: true,
              where: "kind = 'private'", name: "one_conversation_per_pair"

    create_table :messages do |t|
      t.references :conversation, null: false, foreign_key: true
      t.references :sender, null: false, foreign_key: { to_table: :users }
      t.text :body, null: false
      t.timestamps
    end
    add_index :messages, %i[conversation_id id]
    add_check_constraint :messages, "char_length(btrim(body)) BETWEEN 1 AND 2000",
                         name: "valid_message_length"
  end
end
