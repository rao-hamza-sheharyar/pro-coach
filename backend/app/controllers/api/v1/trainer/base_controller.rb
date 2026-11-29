module Api
  module V1
    module Trainer
      class BaseController < ApplicationController
        before_action :authenticate!
        before_action { require_role!(:trainer) }
      end
    end
  end
end
