module CoachingSerializer
  module_function

  def client(user)
    { id: user.id, full_name: user.full_name, email: user.email, time_zone: user.time_zone }
  end

  def relationship(rel)
    {
      id: rel.id, trainer_id: rel.trainer_id, client_id: rel.client_id, status: rel.status,
      goal: rel.goal, starting_weight_kg: rel.starting_weight_kg&.to_f, notes: rel.notes
    }
  end

  def trainer(user)
    { id: user.id, full_name: user.full_name, email: user.email }
  end
end
