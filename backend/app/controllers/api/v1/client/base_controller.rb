module Api
  module V1
    module Client
      class BaseController < ApplicationController
        before_action :authenticate!
        before_action { require_role!(:client) }
      end
    end
  end
end
