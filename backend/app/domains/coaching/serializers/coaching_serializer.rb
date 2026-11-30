module CoachingSerializer
  module_function

  def client(user)
    { id: user.id, full_name: user.full_name, email: user.email, time_zone: user.time_zone }
  end

  def relationship(rel)
    {
      id: rel.id, trainer_id: rel.trainer_id, client_id: rel.client_id, status: rel.status,
      goal: rel.goal, starting_weight_kg: rel.starting_weight_kg&.to_f, notes: rel.notes,
      client_track: rel.client_track, prep_category: rel.prep_category,
      contest_name: rel.contest_name, show_date: rel.show_date&.iso8601
    }
  end

  # Trainer-only view: adds intake link state and countdown to the show, in the trainer's time zone.
  def trainer_relationship(rel)
    days = rel.show_date && (rel.show_date - today_for(rel.trainer)).to_i
    relationship(rel).merge(
      intake_token: rel.intake_token, intake_completed_at: rel.intake_completed_at&.iso8601,
      days_to_show: days, weeks_out: days && days >= 0 ? (days / 7.0).ceil : nil
    )
  end

  def payment(pay, trainer: nil)
    return nil unless pay

    {
      id: pay.id, status: pay.status, total_amount: pay.total_amount.to_f, amount_paid: pay.amount_paid.to_f,
      currency: pay.currency, paid_on: pay.paid_on&.iso8601, cycle_weeks: pay.cycle_weeks,
      cycle_start_date: pay.cycle_start_date.iso8601, renewal_date: pay.renewal_date.iso8601,
      payment_method: pay.payment_method, notes: pay.notes,
      days_until_renewal: trainer && (pay.renewal_date - today_for(trainer)).to_i,
      invoice: invoice(pay.invoice)
    }
  end

  def invoice(inv)
    return nil unless inv

    {
      id: inv.id, invoice_number: inv.invoice_number, share_token: inv.share_token,
      issued_on: inv.issued_on.iso8601, sent_at: inv.sent_at&.iso8601, sent_to: inv.sent_to
    }
  end

  # A row on the trainer fees page: the cycle plus who it belongs to.
  def fee_row(row, trainer:)
    rel = row.payment.coaching_relationship
    payment(row.payment, trainer: trainer).merge(
      client: { id: rel.client_id, full_name: rel.client.full_name, email: rel.client.email },
      is_current: row.current, due_soon: row.due_soon
    )
  end

  # Read-only document shown on the public invoice page. Omits internal notes.
  def invoice_document(inv)
    pay = inv.coaching_payment
    {
      invoice_number: inv.invoice_number, issued_on: inv.issued_on.iso8601,
      trainer: trainer(inv.trainer), client: { full_name: inv.client.full_name, email: inv.client.email },
      status: pay.status, currency: pay.currency, total_amount: pay.total_amount.to_f, amount_paid: pay.amount_paid.to_f,
      balance_due: (pay.total_amount - pay.amount_paid).to_f, paid_on: pay.paid_on&.iso8601, payment_method: pay.payment_method,
      cycle_weeks: pay.cycle_weeks, cycle_start_date: pay.cycle_start_date.iso8601, renewal_date: pay.renewal_date.iso8601
    }
  end

  def today_for(user)
    (ActiveSupport::TimeZone[user.time_zone.to_s] || Time.zone).today
  end

  def intake(intake)
    return nil unless intake

    ClientIntake.column_names.excluding("id", "coaching_relationship_id", "created_at", "updated_at").to_h do |col|
      value = intake[col]
      [col, value.is_a?(BigDecimal) ? value.to_f : value]
    end
  end

  def trainer(user)
    { id: user.id, full_name: user.full_name, email: user.email }
  end
end
