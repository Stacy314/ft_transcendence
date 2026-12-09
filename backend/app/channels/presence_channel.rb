class PresenceChannel < ApplicationCable::Channel
  def subscribed
    return reject unless current_user

    stream_from "presence"
  end

  # The client calls this after subscription confirmation, when the live
  # stream is installed. Versions handle events racing the snapshot read.
  def snapshot
    PresenceConnection.expire_stale!
    users = User.pluck(:id, :online, :presence_version).map { |id, online, version|
      { user_id: id, online: online, version: version }
    }
    transmit({ type: "presence.snapshot", users: users })
  end

  def heartbeat
    connection.refresh_presence
  end
end
