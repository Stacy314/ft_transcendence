class RemoveAvatarFromUsers < ActiveRecord::Migration[8.1]
  def change
    # Avatars are Active Storage attachments now; this column only ever held
    # a seed-time path string and was never read by the API.
    remove_column :users, :avatar, :string
  end
end
