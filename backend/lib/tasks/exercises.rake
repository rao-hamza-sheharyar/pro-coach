namespace :exercises do
  desc "Import core exercises and GIFs (SOURCE=/tmp/exercises-dataset PER_BODY_PART=20)"
  task import: :environment do
    result = Exercises::Importer.call(
      source: ENV.fetch("SOURCE", "/tmp/exercises-dataset"),
      per_body_part: ENV.fetch("PER_BODY_PART", Exercises::Importer::PER_BODY_PART).to_i
    )
    puts "Imported #{result.imported} exercises (#{result.by_body_part.map { |k, v| "#{k}: #{v}" }.join(', ')})"
    puts "Skipped #{result.missing_gifs.size} without a GIF: #{result.missing_gifs.join(', ')}" if result.missing_gifs.any?
  end
end
