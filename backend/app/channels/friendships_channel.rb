class FriendshipsChannel < ApplicationCable::Channel
  def subscribed
    return reject unless current_user

    stream_from "friendships:#{current_user.id}"
  end
end
