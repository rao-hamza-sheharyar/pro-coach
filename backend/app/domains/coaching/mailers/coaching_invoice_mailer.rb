class CoachingInvoiceMailer < ApplicationMailer
  def invoice_email(invoice, url)
    payment = invoice.coaching_payment
    trainer = invoice.trainer
    client = invoice.client
    balance = payment.total_amount - payment.amount_paid

    body = <<~TEXT
      Hi #{client.full_name.to_s.split.first},

      #{trainer.full_name} has sent you invoice #{invoice.invoice_number}.

      Coaching cycle: #{payment.cycle_start_date.strftime('%-d %b %Y')} to #{payment.renewal_date.strftime('%-d %b %Y')} (#{payment.cycle_weeks} weeks)
      Total: #{format('%.2f', payment.total_amount)} #{payment.currency}
      Paid: #{format('%.2f', payment.amount_paid)} #{payment.currency}
      Balance due: #{format('%.2f', balance)} #{payment.currency}

      View or print your invoice:
      #{url}
    TEXT

    mail(to: client.email, subject: "Invoice #{invoice.invoice_number} from #{trainer.full_name}", reply_to: trainer.email) do |format|
      format.text { render plain: body }
    end
  end
end
