module Plans
  # Creates/updates a template and, when +children+ is given, replaces its ordered
  # child rows (position = array index) atomically. +children+ nil leaves them untouched.
  class SaveTemplate
    Result = Struct.new(:template, :errors) do
      def success? = errors.empty?
    end

    class << self
      attr_reader :child_association, :child_label

      def children(association, label:)
        @child_association = association
        @child_label = label
      end

      def call(template:, attrs:, children: nil) = new(template, attrs, children).call
    end

    def initialize(template, attrs, children)
      @template = template
      @attrs = attrs
      @children = children
    end

    def call
      ActiveRecord::Base.transaction do
        @template.assign_attributes(@attrs)
        @template.save!
        replace_children! unless @children.nil?
      end
      Result.new(@template, [])
    rescue ActiveRecord::RecordInvalid => e
      Result.new(@template, e.record.errors.full_messages.map { |m| prefix(e.record, m) })
    end

    private

    def association = @template.public_send(self.class.child_association)

    def replace_children!
      association.destroy_all
      @children.each_with_index do |attrs, index|
        @index = index
        association.create!(attrs.merge(position: index))
      end
      association.reset
    end

    def prefix(record, message)
      return message if record == @template || @index.nil?

      "#{self.class.child_label} #{@index + 1}: #{message}"
    end
  end
end
