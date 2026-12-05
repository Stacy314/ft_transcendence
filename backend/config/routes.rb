Rails.application.routes.draw do
  namespace :api do
    get "csrf", to: "csrf#show"
    post "registration", to: "registrations#create"
    resource :session, only: %i[create destroy show]
    resource :profile, only: %i[show update]
    delete "profile/avatar", to: "profiles#destroy_avatar"
    get "users/:id/avatar", to: "avatars#show", as: :user_avatar
    resource :pet, only: %i[show create]
  end

  # Define your application routes per the DSL in https://guides.rubyonrails.org/routing.html

  # Reveal health status on /up that returns 200 if the app boots with no exceptions, otherwise 500.
  # Can be used by load balancers and uptime monitors to verify that the app is live.
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    get "ping" => "ping#show"
  end
end
