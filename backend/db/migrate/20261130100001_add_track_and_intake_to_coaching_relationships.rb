class AddTrackAndIntakeToCoachingRelationships < ActiveRecord::Migration[7.2]
  class MigrationRelationship < ActiveRecord::Base
    self.table_name = "coaching_relationships"
  end

  def up
    add_column :coaching_relationships, :client_track, :string, null: false, default: "general_fitness"
    add_column :coaching_relationships, :prep_category, :string
    add_column :coaching_relationships, :contest_name, :string
    add_column :coaching_relationships, :show_date, :date
    add_column :coaching_relationships, :intake_token, :string
    add_column :coaching_relationships, :intake_completed_at, :datetime

    MigrationRelationship.reset_column_information
    MigrationRelationship.find_each { |r| r.update_columns(intake_token: SecureRandom.base58(24)) }

    change_column_null :coaching_relationships, :intake_token, false
    add_index :coaching_relationships, :intake_token, unique: true
    add_index :coaching_relationships, %i[trainer_id client_track]
  end

  def down
    remove_index :coaching_relationships, %i[trainer_id client_track]
    remove_index :coaching_relationships, :intake_token
    remove_columns :coaching_relationships, :client_track, :prep_category, :contest_name, :show_date,
                   :intake_token, :intake_completed_at
  end
end
