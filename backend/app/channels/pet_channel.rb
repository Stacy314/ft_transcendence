class PetChannel < ApplicationCable::Channel
  def subscribed
    pets = current_user.pets if current_user
    pet = if params[:pet_id].present?
      pets&.find_by(id: params[:pet_id])
    else
      pets&.order(:id)&.first
    end

    if pet
      stream_for pet
    else
      reject
    end
  end
end
