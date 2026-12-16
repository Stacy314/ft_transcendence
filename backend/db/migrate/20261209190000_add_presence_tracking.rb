class AddPresenceTracking < ActiveRecord::Migration[8.1]
  def change
    add_column :users, :online, :boolean, null: false, default: false
    add_column :users, :presence_version, :bigint, null: false, default: 0

    create_table :presence_connections do |t|
      t.references :user, null: false, foreign_key: true
      t.uuid :token, null: false
      t.datetime :expires_at, null: false
    end
    add_index :presence_connections, :token, unique: true
    add_index :presence_connections, :expires_at
  end
end
