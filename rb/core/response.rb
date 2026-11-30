# Obsidian SDK response

require_relative '../utility/struct/voxgig_struct'

class ObsidianResponse
  attr_accessor :status, :status_text, :headers, :json_func, :body, :err, :unreadable

  def initialize(resmap = {})
    resmap ||= {}
    s = ObsidianStruct.getprop(resmap, "status")
    @status = s.is_a?(Numeric) ? s.to_i : -1
    st = ObsidianStruct.getprop(resmap, "statusText")
    @status_text = st.is_a?(String) ? st : ""
    @headers = ObsidianStruct.getprop(resmap, "headers")
    jf = ObsidianStruct.getprop(resmap, "json")
    @json_func = jf.is_a?(Proc) ? jf : nil
    @body = ObsidianStruct.getprop(resmap, "body")
    @err = ObsidianStruct.getprop(resmap, "err")
    # Set by a transport that could not read a non-blank body as JSON.
    @unreadable = true == ObsidianStruct.getprop(resmap, "unreadable")
  end
end
