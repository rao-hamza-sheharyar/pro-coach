module Exercises
  # Infers a granular training region (e.g. upper_chest, rear_delt) from an exercise's name and target muscle.
  module SubPartClassifier
    module_function

    def call(body_part:, name:, target:)
      n = name.to_s.downcase
      t = target.to_s.downcase
      case body_part
      when "chest" then chest(n)
      when "back" then back(n, t)
      when "shoulders" then shoulders(n, t)
      when "upper arms" then arms(n, t)
      when "upper legs" then legs(n, t)
      when "lower legs" then "calves"
      when "waist" then n.match?(/oblique|side bend|twist|woodchop|russian/) ? "obliques" : "core"
      end
    end

    def chest(name)
      return "upper_chest" if name.include?("incline")
      return "lower_chest" if name.match?(/decline|dip/)

      "mid_chest"
    end

    def back(name, target)
      return "traps" if target == "traps" || name.include?("shrug")
      return "lower_back" if target == "spine" || name.match?(/hyperextension|back extension|good morning|deadlift/)
      return "lats" if target == "lats" || name.match?(/pull-up|pull up|chin-up|pulldown|pull-down|pullover/)

      "mid_back"
    end

    def shoulders(name, target)
      return "traps" if target == "traps" || name.include?("shrug")
      return "rear_delt" if name.match?(/rear|reverse fly|reverse flye|face pull/)
      return "side_delt" if name.match?(/lateral|side raise|upright row/)

      "front_delt"
    end

    def arms(name, target)
      return "biceps" if target == "biceps"
      return "triceps" if target == "triceps"

      name.match?(/curl/) ? "biceps" : "triceps"
    end

    def legs(name, target)
      return "glutes" if target == "glutes"
      return "hamstrings" if target == "hamstrings"
      return "adductors" if target == "adductors"
      return "abductors" if target == "abductors"
      return "quads" if target == "quads"
      return "glutes" if name.match?(/hip thrust|glute|bridge|kickback/)
      return "hamstrings" if name.match?(/leg curl|romanian|stiff|good morning/)

      "quads"
    end
  end
end
