class PhotoSchedule < ApplicationRecord
  include ScheduleEntry

  validates :label, presence: true
end
