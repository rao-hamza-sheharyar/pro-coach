module Coaching
  # Trainer-wide view of billing cycles with summary totals. Totals cover GBP cycles only.
  class FeesOverview
    CURRENCY = "GBP".freeze
    DUE_SOON_DAYS = 7
    FILTERS = %w[all paid partial pending due_soon].freeze

    Row = Struct.new(:payment, :current, :due_soon)
    Result = Struct.new(:summary, :counts, :rows)

    def self.call(...) = new(...).call

    def initialize(trainer:, status: nil, today: Date.current)
      @trainer = trainer
      @status = FILTERS.include?(status.to_s) ? status.to_s : "all"
      @today = today
    end

    def call
      rows = build_rows
      Result.new(summary(rows), counts(rows), filter(rows))
    end

    private

    def build_rows
      payments = CoachingPayment.joins(:coaching_relationship)
                                .where(coaching_relationships: { trainer_id: @trainer.id })
                                .includes(:invoice, coaching_relationship: :client)
                                .order(cycle_start_date: :desc, id: :desc).to_a
      latest_ids = payments.group_by(&:coaching_relationship_id).transform_values { |ps| ps.first.id }.values.to_set
      payments.map do |p|
        current = latest_ids.include?(p.id)
        Row.new(p, current, current && p.renewal_date <= @today + DUE_SOON_DAYS)
      end
    end

    def summary(rows)
      gbp = rows.select { |r| r.payment.currency == CURRENCY }
      open_rows = gbp.select { |r| r.payment.status != "paid" }
      due = gbp.select(&:due_soon)
      {
        currency: CURRENCY,
        collected: gbp.sum { |r| r.payment.amount_paid }.to_f,
        outstanding: open_rows.sum { |r| r.payment.total_amount - r.payment.amount_paid }.to_f,
        outstanding_count: open_rows.size,
        due_soon: due.sum { |r| r.payment.total_amount }.to_f,
        due_soon_count: due.size
      }
    end

    def counts(rows)
      {
        all: rows.size,
        paid: rows.count { |r| r.payment.status == "paid" },
        partial: rows.count { |r| r.payment.status == "partial" },
        pending: rows.count { |r| r.payment.status == "pending" },
        due_soon: rows.count(&:due_soon)
      }
    end

    def filter(rows)
      case @status
      when "all" then rows
      when "due_soon" then rows.select(&:due_soon)
      else rows.select { |r| r.payment.status == @status }
      end
    end
  end
end
