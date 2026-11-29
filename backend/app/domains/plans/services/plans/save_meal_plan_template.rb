module Plans
  class SaveMealPlanTemplate < SaveTemplate
    children :meal_slots, label: "Meal slot"
  end
end
