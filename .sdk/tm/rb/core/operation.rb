# Obsidian SDK operation

require_relative '../utility/struct/voxgig_struct'

class ObsidianOperation
  attr_accessor :entity, :name, :input, :points, :alias_map

  def initialize(opmap = {})
    opmap ||= {}
    e = ObsidianStruct.getprop(opmap, "entity")
    @entity = (e.is_a?(String) && !e.empty?) ? e : "_"
    n = ObsidianStruct.getprop(opmap, "name")
    @name = (n.is_a?(String) && !n.empty?) ? n : "_"
    i = ObsidianStruct.getprop(opmap, "input")
    @input = (i.is_a?(String) && !i.empty?) ? i : "_"

    @points = []
    raw_points = ObsidianStruct.getprop(opmap, "points")
    if raw_points.is_a?(Array)
      raw_points.each { |t| @points << t if t.is_a?(Hash) }
    end

    raw_alias = ObsidianStruct.getprop(opmap, "alias")
    @alias_map = raw_alias.is_a?(Hash) ? raw_alias : nil
  end
end
