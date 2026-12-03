require "rails_helper"
require "tmpdir"

RSpec.describe Exercises::Importer do
  def row(id, name, body_part, target, equipment)
    { "id" => id, "name" => name, "body_part" => body_part, "target" => target, "equipment" => equipment,
      "secondary_muscles" => ["triceps"], "instruction_steps" => { "en" => ["Step one"] }, "gif_url" => "videos/#{id}.gif" }
  end

  let(:source) { Pathname.new(Dir.mktmpdir) }
  let(:gifs) { Pathname.new(Dir.mktmpdir) }

  before do
    FileUtils.mkdir_p(source.join("data"))
    FileUtils.mkdir_p(source.join("videos"))
    rows = [row("0001", "incline bench press", "chest", "pectorals", "barbell"),
            row("0002", "cable fly", "chest", "pectorals", "cable"),
            row("0003", "lateral raise", "shoulders", "delts", "dumbbell"),
            row("0004", "band pull apart", "back", "upper back", "band")]
    source.join("data/exercises.json").write(rows.to_json)
    %w[0001 0003].each { |id| source.join("videos/#{id}.gif").write("GIF89a") }
  end

  it "imports matching exercises idempotently and copies their GIFs" do
    result = described_class.call(source: source, per_body_part: 5, gif_dir: gifs)
    expect(result.imported).to eq(2)
    expect(result.missing_gifs).to eq(["0002"])
    ex = Exercise.find_by!(external_id: "0001")
    expect(ex).to have_attributes(name: "Incline Bench Press", sub_part: "upper_chest", gif_url: "/exercises/gifs/0001.gif", instructions: ["Step one"])
    expect(gifs.join("0001.gif")).to exist

    expect { described_class.call(source: source, per_body_part: 5, gif_dir: gifs) }.not_to change(Exercise, :count)
  end

  it "infers granular sub parts" do
    c = Exercises::SubPartClassifier
    expect(c.call(body_part: "shoulders", name: "dumbbell lateral raise", target: "delts")).to eq("side_delt")
    expect(c.call(body_part: "shoulders", name: "face pull", target: "delts")).to eq("rear_delt")
    expect(c.call(body_part: "back", name: "lat pulldown", target: "lats")).to eq("lats")
    expect(c.call(body_part: "upper legs", name: "romanian deadlift", target: "hamstrings")).to eq("hamstrings")
    expect(c.call(body_part: "chest", name: "decline press", target: "pectorals")).to eq("lower_chest")
  end

  it "fails clearly when the dataset is missing" do
    expect { described_class.call(source: "/nonexistent", gif_dir: gifs) }.to raise_error(ArgumentError, /Dataset not found/)
  end
end
