module Plans
  class SaveWorkoutTemplate < SaveTemplate
    children :workout_exercises, label: "Exercise"
  end
end
