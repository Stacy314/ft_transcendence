Rails.application.routes.draw do
  mount ActionCable.server => "/cable"
  namespace :api, defaults: { format: :json } do
    get "csrf", to: "csrf#show"
    post "auth/signup", to: "registrations#create"
    post "auth/login", to: "sessions#create"
    delete "auth/logout", to: "sessions#destroy"
    get "auth/me", to: "sessions#show"
    get "profile", to: "profiles#show"
    patch "profile", to: "profiles#update"
    get "chat/users", to: "chat_users#index"
    resources :conversations, only: %i[index create] do
      resources :messages, only: %i[index create]
    end
    delete "profile/avatar", to: "profiles#destroy_avatar"
    get "users", to: "users#index"
    get "users/:id/avatar", to: "avatars#show", as: :user_avatar
    # Last, and constrained to the username format, so it cannot swallow the
    # avatar route above or any future /api/users/... path.
    get "users/:username", to: "users#show", as: :user, constraints: { username: /[a-zA-Z0-9_]+/ }
    # The client thinks in two nouns: a friend and a friend request,
    #while both are the same row seen at a different stage.
    resources :friends, only: %i[index create destroy]
    resources :friend_requests, only: %i[update destroy]
    resource :pet, only: %i[show create] do
      patch :feed
      patch :play
      patch :clean
    end
  end

  # Define your application routes per the DSL in https://guides.rubyonrails.org/routing.html

  # Reveal health status on /up that returns 200 if the app boots with no exceptions, otherwise 500.
  # Can be used by load balancers and uptime monitors to verify that the app is live.
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    get "ping" => "ping#show"
  end
end
