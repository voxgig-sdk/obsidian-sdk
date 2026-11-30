# Obsidian SDK result

require_relative '../utility/struct/voxgig_struct'

class ObsidianResult
  attr_accessor :ok, :status, :status_text, :headers, :body, :text, :err, :resdata, :resmatch,
                :paging, :streaming, :stream

  def initialize(resmap = {})
    resmap ||= {}
    @ok = ObsidianStruct.getprop(resmap, "ok") == true
    s = ObsidianStruct.getprop(resmap, "status")
    @status = s.is_a?(Numeric) ? s.to_i : -1
    st = ObsidianStruct.getprop(resmap, "statusText")
    @status_text = st.is_a?(String) ? st : ""
    h = ObsidianStruct.getprop(resmap, "headers")
    @headers = h.is_a?(Hash) ? h : {}
    @body = ObsidianStruct.getprop(resmap, "body")
    # The body verbatim, where the transport read it as text.
    @text = ObsidianStruct.getprop(resmap, "text")
    @err = ObsidianStruct.getprop(resmap, "err")
    @resdata = ObsidianStruct.getprop(resmap, "resdata")
    rm = ObsidianStruct.getprop(resmap, "resmatch")
    @resmatch = rm.is_a?(Hash) ? rm : nil
  end
end
