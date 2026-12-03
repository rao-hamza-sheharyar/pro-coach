Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    namespace :v1 do
      post "auth/signup", to: "auth#signup"
      post "auth/login", to: "auth#login"
      get "auth/me", to: "auth#me"

      resources :exercises, only: :index
      resources :clients, only: [] do
        resource :workout_plan, only: %i[show create update]
      end
      get "invoices/:token", to: "invoices#show"
      get "intake/:token", to: "intakes#show"
      post "intake/:token", to: "intakes#create"

      namespace :trainer do
        resources :clients, only: %i[index show create update] do
          resources :schedules, only: :index
          resources :payments, only: %i[index create update]
        end
        get "fees", to: "fees#index"
        post "payments/:id/invoice", to: "invoices#create"
        post "invoices/:id/send", to: "invoices#deliver"
        post "schedules/assign", to: "schedules#assign"
        delete "schedules/item", to: "schedules#unassign"
        resources :workout_templates, only: %i[index show create update destroy]
        resources :meal_plan_templates, only: %i[index show create update destroy]
      end

      namespace :client do
        resource :profile, only: :show, controller: "profile"
        resource :agenda, only: :show, controller: "agenda"
      end
    end
  end
end
