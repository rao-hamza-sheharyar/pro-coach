Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    namespace :v1 do
      post "auth/signup", to: "auth#signup"
      post "auth/login", to: "auth#login"
      get "auth/me", to: "auth#me"

      namespace :trainer do
        resources :clients, only: %i[index create update]
        resources :workout_templates, only: %i[index show create update destroy]
        resources :meal_plan_templates, only: %i[index show create update destroy]
      end

      namespace :client do
        resource :profile, only: :show, controller: "profile"
      end
    end
  end
end
