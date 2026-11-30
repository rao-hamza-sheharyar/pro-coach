class ScheduledMealPlan < ApplicationRecord
  include ScheduleEntry

  belongs_to :meal_plan_template

  validate { template_must_belong_to_trainer(meal_plan_template) }
end
