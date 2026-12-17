class ExpirePresenceJob < ApplicationJob
  def perform
    PresenceConnection.expire_stale!
  end
end
