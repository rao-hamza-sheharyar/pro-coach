require "json"
require "fileutils"

module Exercises
  # Imports a balanced set of core gym exercises (and their GIFs) from the open exercises dataset.
  class Importer
    BODY_PARTS = ["chest", "back", "shoulders", "upper arms", "upper legs", "lower legs", "waist"].freeze
    EQUIPMENT = ["barbell", "dumbbell", "cable", "leverage machine", "smith machine", "body weight"].freeze
    PER_BODY_PART = 20
    NICHE_TARGETS = ["adductors", "abductors"].freeze
    GIF_DIR = Rails.root.join("public/exercises/gifs")

    Result = Struct.new(:imported, :missing_gifs, :by_body_part)

    def self.call(**options) = new(**options).call

    def initialize(source: "/tmp/exercises-dataset", per_body_part: PER_BODY_PART, gif_dir: GIF_DIR)
      @source = Pathname.new(source)
      @per = per_body_part
      @gif_dir = Pathname.new(gif_dir)
    end

    def call
      raise ArgumentError, "Dataset not found at #{@source}" unless @source.join("data/exercises.json").exist?

      FileUtils.mkdir_p(@gif_dir)
      rows = select(JSON.parse(@source.join("data/exercises.json").read))
      missing = []
      rows.each { |row| missing << row["id"] unless import_one(row) }
      Result.new(rows.size - missing.size, missing, rows.group_by { |r| r["body_part"] }.transform_values(&:size))
    end

    private

    def import_one(row)
      gif = @source.join(row["gif_url"].to_s)
      return false unless gif.file?

      FileUtils.cp(gif, @gif_dir.join("#{row['id']}.gif"))
      exercise = Exercise.find_or_initialize_by(external_id: row["id"])
      exercise.update!(attributes_for(row))
      true
    end

    def attributes_for(row)
      {
        name: row["name"].to_s.split.map(&:capitalize).join(" "),
        body_part: row["body_part"], target_muscle: row["target"], equipment: row["equipment"],
        sub_part: SubPartClassifier.call(body_part: row["body_part"], name: row["name"], target: row["target"]),
        secondary_muscles: row["secondary_muscles"] || [],
        instructions: row.dig("instruction_steps", "en") || [row.dig("instructions", "en")].compact,
        gif_url: "/exercises/gifs/#{row['id']}.gif", is_custom: false
      }
    end

    # Round-robins across sub-part and equipment buckets so every region and implement is represented.
    def select(all)
      BODY_PARTS.flat_map do |part|
        pool = all.select { |r| r["body_part"] == part && EQUIPMENT.include?(r["equipment"]) && r["name"].length <= 40 && !NICHE_TARGETS.include?(r["target"]) }
        pool.each { |r| r["_sub"] = SubPartClassifier.call(body_part: part, name: r["name"], target: r["target"]) }
        buckets = pool.group_by { |r| r["_sub"] }.transform_values do |list|
          list.sort_by { |r| [r["name"].split.size, r["name"]] }.group_by { |r| r["equipment"] }.values
        end
        pick(buckets, @per)
      end
    end

    def pick(buckets, limit)
      chosen = []
      queues = buckets.transform_values { |by_equipment| by_equipment.map(&:dup) }
      until chosen.size >= limit || queues.values.all? { |q| q.all?(&:empty?) }
        queues.each_value do |by_equipment|
          break if chosen.size >= limit

          list = by_equipment.reject(&:empty?).min_by { |q| equipment_count(chosen, q.first) }
          chosen << list.shift if list
        end
      end
      chosen
    end

    def equipment_count(chosen, row) = chosen.count { |c| c["equipment"] == row["equipment"] }
  end
end
