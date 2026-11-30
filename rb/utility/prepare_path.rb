# Obsidian SDK utility: prepare_path
require_relative 'struct/voxgig_struct'
module ObsidianUtilities
  PreparePath = ->(ctx) {
    point = ctx.point
    parts = []
    if point
      p = ObsidianStruct.getprop(point, "parts")
      parts = p if p.is_a?(Array)
    end
    ObsidianStruct.join(parts, "/", true)
  }
end
