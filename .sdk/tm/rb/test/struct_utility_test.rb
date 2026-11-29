# Obsidian SDK struct utility test
#
# Corpus sections run through the vendored omni runner, via the resolver
# in test/omni.rb (struct-runner shape over native voxgig_omni;
# test/struct_runner.rb is retired - see
# docs/design/vendor-tag-rollout.md).

require 'minitest/autorun'
require 'json'
require_relative '../Obsidian_sdk'
require_relative 'omni'

# A helper for deep equality comparison using JSON round-trip.
def deep_equal(a, b)
  normalize = lambda { |v|
    case v
    when Hash
      sorted = {}
      v.keys.sort.each { |k| sorted[k] = normalize.call(v[k]) }
      sorted
    when Array
      v.map { |e| normalize.call(e) }
    else
      v
    end
  }
  JSON.generate(normalize.call(a)) == JSON.generate(normalize.call(b))
rescue
  a == b
end

# Path to the JSON test file
STRUCT_TEST_JSON_FILE = File.join(__dir__, '../SDKREL/.sdk/test/test.json')

class StructUtilityTest < Minitest::Test
  def setup
    # The struct corpus drives the LIVE SDK's struct utilities, as ts does.
    @client       = ObsidianSDK.test(nil, nil)
    @runner       = ObsidianOmni.make_runner(STRUCT_TEST_JSON_FILE, @client)
    @runpack      = @runner.call('struct')
    @spec         = @runpack[:spec]
    @runset       = @runpack[:runset]
    @runsetflags  = @runpack[:runsetflags]
    @struct       = ObsidianStruct
    @minor_spec   = @spec["minor"]
    @walk_spec    = @spec["walk"]
    @merge_spec   = @spec["merge"]
    @getpath_spec = @spec["getpath"]
    @inject_spec  = @spec["inject"]
  end

  def test_exists
    %i[
      clone delprop escre escurl filter flatten getdef getelem getpath getprop
      haskey inject isempty isfunc iskey islist ismap isnode items join jsonify
      keysof merge pad pathify select setpath setprop size slice strkey stringify
      transform typify typename validate walk jm jt
      checkPlacement injectorArgs injectChild
    ].each do |meth|
      assert_respond_to @struct, meth, "Expected ObsidianStruct to respond to #{meth}"
    end
  end

  # --- Minor tests ---

  def test_minor_isnode
    @runsetflags.call(@minor_spec["isnode"], {}, ObsidianStruct.method(:isnode))
  end

  def test_minor_ismap
    @runsetflags.call(@minor_spec["ismap"], {}, ObsidianStruct.method(:ismap))
  end

  def test_minor_islist
    @runsetflags.call(@minor_spec["islist"], {}, ObsidianStruct.method(:islist))
  end

  def test_minor_iskey
    @runsetflags.call(@minor_spec["iskey"], { "null" => false }, ObsidianStruct.method(:iskey))
  end

  def test_minor_strkey
    @runsetflags.call(@minor_spec["strkey"], { "null" => false }, ObsidianStruct.method(:strkey))
  end

  def test_minor_isempty
    @runsetflags.call(@minor_spec["isempty"], { "null" => false }, ObsidianStruct.method(:isempty))
  end

  def test_minor_isfunc
    @runsetflags.call(@minor_spec["isfunc"], {}, ObsidianStruct.method(:isfunc))
    f0 = -> { nil }
    assert_equal true, ObsidianStruct.isfunc(f0)
    assert_equal false, ObsidianStruct.isfunc(123)
  end

  def test_minor_clone
    @runsetflags.call(@minor_spec["clone"], { "null" => false }, ObsidianStruct.method(:clone))
    f0 = -> { nil }
    result = ObsidianStruct.clone({ "a" => f0 })
    assert_equal true, deep_equal(result, { "a" => f0 })
  end

  def test_minor_escre
    @runsetflags.call(@minor_spec["escre"], {}, ObsidianStruct.method(:escre))
  end

  def test_minor_escurl
    @runsetflags.call(@minor_spec["escurl"], {}, ObsidianStruct.method(:escurl))
  end

  def test_minor_stringify
    @runsetflags.call(@minor_spec["stringify"], {}, lambda { |vin|
      value = vin.key?("val") ? (vin["val"] == ObsidianOmni::NULLMARK ? "null" : vin["val"]) : ""
      ObsidianStruct.stringify(value, vin["max"])
    })
  end

  def test_minor_pathify
    @runsetflags.call(@minor_spec["pathify"], { "null" => false }, lambda { |vin|
      path = vin.key?("path") ? vin["path"] : ObsidianStruct::UNDEF
      ObsidianStruct.pathify(path, vin["startin"] || vin["from"], vin["endin"])
    })
  end

  def test_minor_items
    @runsetflags.call(@minor_spec["items"], {}, ObsidianStruct.method(:items))
  end

  def test_minor_getprop
    @runsetflags.call(@minor_spec["getprop"], { "null" => false }, lambda { |vin|
      if vin["alt"].nil?
        ObsidianStruct.getprop(vin["val"], vin["key"])
      else
        ObsidianStruct.getprop(vin["val"], vin["key"], vin["alt"])
      end
    })
  end

  def test_minor_getelem
    @runsetflags.call(@minor_spec["getelem"], { "null" => false }, lambda { |vin|
      if vin.key?("alt")
        ObsidianStruct.getelem(vin["val"], vin["key"], vin["alt"])
      else
        ObsidianStruct.getelem(vin["val"], vin["key"])
      end
    })
  end

  def test_minor_edge_getprop
    strarr = ['a', 'b', 'c', 'd', 'e']
    assert deep_equal(ObsidianStruct.getprop(strarr, 2), 'c')
    assert deep_equal(ObsidianStruct.getprop(strarr, '2'), 'c')
    intarr = [2, 3, 5, 7, 11]
    assert deep_equal(ObsidianStruct.getprop(intarr, 2), 5)
    assert deep_equal(ObsidianStruct.getprop(intarr, '2'), 5)
  end

  def test_minor_setprop
    @runsetflags.call(@minor_spec["setprop"], { "null" => false }, lambda { |vin|
      if vin.key?("val")
        ObsidianStruct.setprop(vin["parent"], vin["key"], vin["val"])
      else
        ObsidianStruct.setprop(vin["parent"], vin["key"])
      end
    })
  end

  def test_minor_delprop
    @runsetflags.call(@minor_spec["delprop"], {}, lambda { |vin|
      ObsidianStruct.delprop(vin["parent"], vin["key"])
    })
  end

  def test_minor_edge_setprop
    strarr0 = ['a', 'b', 'c', 'd', 'e']
    strarr1 = ['a', 'b', 'c', 'd', 'e']
    assert deep_equal(ObsidianStruct.setprop(strarr0, 2, 'C'), ['a', 'b', 'C', 'd', 'e'])
    assert deep_equal(ObsidianStruct.setprop(strarr1, '2', 'CC'), ['a', 'b', 'CC', 'd', 'e'])
  end

  def test_minor_haskey
    @runsetflags.call(@minor_spec["haskey"], { "null" => false }, lambda { |vin|
      ObsidianStruct.haskey(vin["src"], vin["key"])
    })
  end

  def test_minor_keysof
    @runsetflags.call(@minor_spec["keysof"], {}, ObsidianStruct.method(:keysof))
  end

  def test_minor_join
    @runsetflags.call(@minor_spec["join"], { "null" => false }, lambda { |vin|
      ObsidianStruct.join(vin["val"], vin["sep"], vin["url"])
    })
  end

  def test_minor_jsonify
    @runsetflags.call(@minor_spec["jsonify"], { "null" => false }, lambda { |vin|
      ObsidianStruct.jsonify(vin["val"], vin["flags"])
    })
  end

  def test_minor_flatten
    @runsetflags.call(@minor_spec["flatten"], {}, lambda { |vin|
      ObsidianStruct.flatten(vin["val"], vin["depth"])
    })
  end

  def test_minor_filter
    checks = {
      "gt3" => lambda { |item| item[1].is_a?(Numeric) && item[1] > 3 },
      "lt3" => lambda { |item| item[1].is_a?(Numeric) && item[1] < 3 },
    }
    @runsetflags.call(@minor_spec["filter"], {}, lambda { |vin|
      check = checks[vin["check"]] || lambda { |_item| true }
      ObsidianStruct.filter(vin["val"], check)
    })
  end

  def test_minor_typename
    @runsetflags.call(@minor_spec["typename"], {}, ObsidianStruct.method(:typename))
  end

  def test_minor_typify
    @runsetflags.call(@minor_spec["typify"], { "null" => false }, ObsidianStruct.method(:typify))
  end

  def test_minor_size
    @runsetflags.call(@minor_spec["size"], { "null" => false }, ObsidianStruct.method(:size))
  end

  def test_minor_slice
    @runsetflags.call(@minor_spec["slice"], { "null" => false }, lambda { |vin|
      ObsidianStruct.slice(vin["val"], vin["start"], vin["end"])
    })
  end

  def test_minor_pad
    @runsetflags.call(@minor_spec["pad"], {}, lambda { |vin|
      ObsidianStruct.pad(vin["val"], vin["pad"], vin["char"])
    })
  end

  def test_minor_setpath
    @runsetflags.call(@minor_spec["setpath"], {}, lambda { |vin|
      ObsidianStruct.setpath(vin["store"], vin["path"], vin["val"])
    })
  end

  def test_minor_getdef
    f0 = -> { nil }
    assert_equal 1, ObsidianStruct.getdef(1, 2)
    assert_equal 2, ObsidianStruct.getdef(nil, 2)
    assert_equal "a", ObsidianStruct.getdef("a", "b")
    assert_equal "b", ObsidianStruct.getdef(nil, "b")
  end

  # --- Walk tests ---

  def test_walk_log
    spec_log = @walk_spec["log"]
    test_input = ObsidianStruct.clone(spec_log["in"])
    expected_log = spec_log["out"]

    log = []

    walklog = lambda do |key, val, parent, path|
      k_str = key.nil? ? "" : ObsidianStruct.stringify(key)
      p_str = parent.nil? ? "" : ObsidianStruct.stringify(parent)
      v_str = ObsidianStruct.stringify(val)
      t_str = ObsidianStruct.pathify(path)
      log << "k=#{k_str}, v=#{v_str}, p=#{p_str}, t=#{t_str}"
      val
    end

    # after only
    ObsidianStruct.walk(test_input, nil, walklog)
    assert deep_equal(log, expected_log["after"]),
      "Walk log (after) failed.\nExpected: #{expected_log["after"].inspect}\nGot: #{log.inspect}"

    log = []
    test_input = ObsidianStruct.clone(spec_log["in"])
    # before only
    ObsidianStruct.walk(test_input, walklog)
    assert deep_equal(log, expected_log["before"]),
      "Walk log (before) failed.\nExpected: #{expected_log["before"].inspect}\nGot: #{log.inspect}"

    log = []
    test_input = ObsidianStruct.clone(spec_log["in"])
    # both
    ObsidianStruct.walk(test_input, walklog, walklog)
    assert deep_equal(log, expected_log["both"]),
      "Walk log (both) failed.\nExpected: #{expected_log["both"].inspect}\nGot: #{log.inspect}"
  end

  def test_walk_basic
    spec_basic = @walk_spec["basic"]
    spec_basic["set"].each do |tc|
      input = tc["in"]
      expected = tc["out"]

      walkpath = lambda do |_key, val, _parent, path|
        val.is_a?(String) ? "#{val}~#{path.join('.')}" : val
      end

      result = ObsidianStruct.walk(input, walkpath)
      assert deep_equal(result, expected), "Walk basic: expected #{expected.inspect}, got #{result.inspect}"
    end
  end

  def test_walk_depth
    @runsetflags.call(@walk_spec["depth"], { "null" => false }, lambda { |vin|
      top = nil
      cur = nil
      copy = lambda { |key, val, _parent, _path|
        if key.nil? || ObsidianStruct.isnode(val)
          child = ObsidianStruct.islist(val) ? [] : {}
          if key.nil?
            top = cur = child
          else
            cur[key.is_a?(String) ? key : key.to_s] = child
            cur = child
          end
        else
          cur[key.is_a?(String) ? key : key.to_s] = val
        end
        val
      }
      ObsidianStruct.walk(vin["src"], copy, nil, vin["maxdepth"])
      top
    })
  end

  def test_walk_copy
    cur = []
    walkcopy = lambda { |key, val, _parent, path|
      if key.nil?
        cur = []
        cur[0] = ObsidianStruct.ismap(val) ? {} : ObsidianStruct.islist(val) ? [] : val
        next val
      end
      v = val
      i = ObsidianStruct.size(path)
      if ObsidianStruct.isnode(v)
        v = ObsidianStruct.ismap(v) ? {} : []
        cur[i] = v
      end
      ObsidianStruct.setprop(cur[i - 1], key, v)
      val
    }
    @runsetflags.call(@walk_spec["copy"], {}, lambda { |vin|
      ObsidianStruct.walk(vin, walkcopy)
      cur[0]
    })
  end

  # --- Merge tests ---

  def test_merge_basic
    spec_merge = @merge_spec["basic"]
    test_input = ObsidianStruct.clone(spec_merge["in"])
    expected_output = spec_merge["out"]
    result = ObsidianStruct.merge(test_input)
    assert deep_equal(result, expected_output),
      "Merge basic: expected #{expected_output.inspect}, got #{result.inspect}"
  end

  def test_merge_cases
    @runsetflags.call(@merge_spec["cases"], {}, ObsidianStruct.method(:merge))
  end

  def test_merge_array
    @runsetflags.call(@merge_spec["array"], {}, ObsidianStruct.method(:merge))
  end

  def test_merge_integrity
    @runsetflags.call(@merge_spec["integrity"], {}, ObsidianStruct.method(:merge))
  end

  def test_merge_depth
    @runsetflags.call(@merge_spec["depth"], {}, lambda { |vin|
      ObsidianStruct.merge(vin["val"], vin["depth"])
    })
  end

  def test_merge_special
    f0 = -> { nil }
    assert deep_equal(ObsidianStruct.merge([f0]), f0)
    assert deep_equal(ObsidianStruct.merge([nil, f0]), f0)
    assert deep_equal(ObsidianStruct.merge([{ "a" => f0 }]), { "a" => f0 })
    assert deep_equal(ObsidianStruct.merge([{ "a" => { "b" => f0 } }]), { "a" => { "b" => f0 } })
  end

  # --- getpath tests ---

  def test_getpath_basic
    @runsetflags.call(@getpath_spec["basic"], { "null" => false }, lambda { |vin|
      ObsidianStruct.getpath(vin["store"], vin["path"])
    })
  end

  def test_getpath_relative
    @runsetflags.call(@getpath_spec["relative"], { "null" => false }, lambda { |vin|
      injdef = {}
      injdef['dparent'] = vin["dparent"] if vin.key?("dparent")
      injdef['dpath'] = vin["dpath"].split('.') if vin.key?("dpath") && vin["dpath"].is_a?(String)
      injdef['dpath'] = vin["dpath"] if vin.key?("dpath") && vin["dpath"].is_a?(Array)
      ObsidianStruct.getpath(vin["store"], vin["path"], injdef)
    })
  end

  def test_getpath_handler
    @runsetflags.call(@getpath_spec["handler"], { "null" => false }, lambda { |vin|
      store = {
        '$TOP' => vin["store"],
        '$FOO' => lambda { 'foo' }
      }
      injdef = {
        'handler' => lambda { |inj, val, ref, _store|
          val.respond_to?(:call) ? val.call : val
        }
      }
      ObsidianStruct.getpath(store, vin["path"], injdef)
    })
  end

  def test_getpath_special
    @runsetflags.call(@getpath_spec["special"], { "null" => false }, lambda { |vin|
      injdef = vin.key?("inj") ? vin["inj"] : nil
      ObsidianStruct.getpath(vin["store"], vin["path"], injdef)
    })
  end

  # --- inject tests ---

  def test_inject_basic
    basic_spec = @inject_spec["basic"]
    test_input = ObsidianStruct.clone(basic_spec["in"])
    result = ObsidianStruct.inject(test_input["val"], test_input["store"])
    expected = basic_spec["out"]
    assert deep_equal(result, expected),
      "Inject basic: expected #{expected.inspect}, got #{result.inspect}"
  end

  def test_inject_string
    testcases = @inject_spec["string"]["set"]
    testcases.each do |entry|
      vin = ObsidianStruct.clone(entry["in"])
      expected = entry["out"]
      result = ObsidianStruct.inject(vin["val"], vin["store"])
      assert deep_equal(result, expected),
        "Inject string: expected #{expected.inspect}, got #{result.inspect}"
    end
  end

  def test_inject_deep
    testcases = @inject_spec["deep"]["set"]
    testcases.each do |entry|
      vin = ObsidianStruct.clone(entry["in"])
      expected = entry["out"]
      result = ObsidianStruct.inject(vin["val"], vin["store"])
      assert deep_equal(result, expected),
        "Inject deep: expected #{expected.inspect}, got #{result.inspect}"
    end
  end

  # --- transform tests ---

  def test_transform_basic
    basic_spec = @spec["transform"]["basic"]
    test_input = ObsidianStruct.clone(basic_spec["in"])
    expected = basic_spec["out"]
    result = ObsidianStruct.transform(test_input["data"], test_input["spec"])
    assert deep_equal(result, expected),
      "Transform basic: expected #{expected.inspect}, got #{result.inspect}"
  end

  def test_transform_paths
    @runsetflags.call(@spec["transform"]["paths"], {}, lambda { |vin|
      ObsidianStruct.transform(vin["data"], vin["spec"])
    })
  end

  def test_transform_cmds
    @runsetflags.call(@spec["transform"]["cmds"], {}, lambda { |vin|
      ObsidianStruct.transform(vin["data"], vin["spec"])
    })
  end

  def test_transform_each
    @runsetflags.call(@spec["transform"]["each"], {}, lambda { |vin|
      ObsidianStruct.transform(vin["data"], vin["spec"])
    })
  end

  def test_transform_pack
    @runsetflags.call(@spec["transform"]["pack"], {}, lambda { |vin|
      ObsidianStruct.transform(vin["data"], vin["spec"])
    })
  end

  def test_transform_ref
    @runsetflags.call(@spec["transform"]["ref"], {}, lambda { |vin|
      ObsidianStruct.transform(vin["data"], vin["spec"])
    })
  end

  def test_transform_format
    @runsetflags.call(@spec["transform"]["format"], { "null" => false }, lambda { |vin|
      ObsidianStruct.transform(vin["data"], vin["spec"])
    })
  end

  def test_transform_apply
    @runsetflags.call(@spec["transform"]["apply"], {}, lambda { |vin|
      ObsidianStruct.transform(vin["data"], vin["spec"])
    })
  end

  def test_transform_edge_apply
    result = ObsidianStruct.transform({}, ['`$APPLY`', lambda { |v, _s, _i| 1 + v }, 1])
    assert_equal 2, result
  end

  def test_transform_modify
    @runsetflags.call(@spec["transform"]["modify"], {}, lambda { |vin|
      ObsidianStruct.transform(
        vin["data"],
        vin["spec"],
        {
          'modify' => lambda { |val, key, parent, *_rest|
            if !key.nil? && !parent.nil? && val.is_a?(String)
              parent[key.to_s] = '@' + val
            end
          }
        }
      )
    })
  end

  def test_transform_extra
    result = ObsidianStruct.transform(
      { "a" => 1 },
      { "x" => "`a`", "b" => "`$COPY`", "c" => "`$UPPER`" },
      {
        'extra' => {
          "b" => 2,
          "$UPPER" => lambda { |inj, *_args|
            path = inj.path
            ObsidianStruct.getprop(path, path.length - 1).to_s.upcase
          }
        }
      }
    )
    expected = { "x" => 1, "b" => 2, "c" => "C" }
    assert deep_equal(result, expected),
      "Transform extra: expected #{expected.inspect}, got #{result.inspect}"
  end

  def test_transform_funcval
    f0 = -> { 99 }
    assert deep_equal(ObsidianStruct.transform({}, { "x" => 1 }), { "x" => 1 })
    assert deep_equal(ObsidianStruct.transform({}, { "x" => f0 }), { "x" => f0 })
    assert deep_equal(ObsidianStruct.transform({ "a" => 1 }, { "x" => "`a`" }), { "x" => 1 })
    assert deep_equal(ObsidianStruct.transform({ "f0" => f0 }, { "x" => "`f0`" }), { "x" => f0 })
  end

  # --- validate tests ---

  # Each validate group, and its null flag. test_validate_every_group fails
  # on a group the corpus holds and this table leaves out.
  VALIDATE_GROUPS = {
    "basic" => false,
    "child" => true,
    "nof" => false,
    "exact" => true,
    "invalid" => false,
    "special" => true,
    "directive" => false,
    "all" => false,
    "len" => false,
    "range" => false,
    "rest" => false,
    "like" => false,
    "unknown" => false,
  }.freeze

  VALIDATE_GROUPS.each do |name, null_flag|
    define_method("test_validate_#{name}") do
      @runsetflags.call(@spec["validate"][name], null_flag ? {} : { "null" => false }, lambda { |vin|
        ObsidianStruct.validate(vin["data"], vin["spec"], vin["inj"])
      })
    end
  end

  def test_validate_every_group
    groups = @spec["validate"].select { |_name, group| group.is_a?(Hash) }.keys
    refute_empty groups, "the corpus holds no validate group"
    assert_equal [], groups - VALIDATE_GROUPS.keys,
      "the corpus holds validate groups this runner does not run"
  end

  def test_validate_edge
    errs = []
    ObsidianStruct.validate({ "x" => 1 }, { "x" => '`$INSTANCE`' }, { 'errs' => errs })
    assert_equal 'Expected field x to be instance, but found integer: 1.', errs[0]
  end

  def test_validate_custom
    errs = []
    extra = {
      "$INTEGER" => lambda { |inj, *_args|
        key = inj.key
        out = ObsidianStruct.getprop(inj.dparent, key)

        t = ObsidianStruct.typify(out)
        if 0 == (ObsidianStruct::T_integer & t)
          inj.errs.push("Not an integer at #{inj.path[1..-1].join('.')}: #{out}")
          return nil
        end
        out
      }
    }

    shape = { "a" => '`$INTEGER`' }

    out = ObsidianStruct.validate({ "a" => 1 }, shape, { 'extra' => extra, 'errs' => errs })
    assert deep_equal(out, { "a" => 1 })
    assert_equal 0, errs.length

    out = ObsidianStruct.validate({ "a" => "A" }, shape, { 'extra' => extra, 'errs' => errs })
    assert deep_equal(out, { "a" => "A" })
    assert deep_equal(errs, ["Not an integer at a: A"])
  end

  # --- select tests ---

  def test_select_basic
    @runsetflags.call(@spec["select"]["basic"], {}, lambda { |vin|
      ObsidianStruct.select(vin["obj"], vin["query"])
    })
  end

  def test_select_operators
    @runsetflags.call(@spec["select"]["operators"], {}, lambda { |vin|
      ObsidianStruct.select(vin["obj"], vin["query"])
    })
  end

  def test_select_edge
    @runsetflags.call(@spec["select"]["edge"], {}, lambda { |vin|
      ObsidianStruct.select(vin["obj"], vin["query"])
    })
  end

  def test_select_alts
    @runsetflags.call(@spec["select"]["alts"], {}, lambda { |vin|
      ObsidianStruct.select(vin["obj"], vin["query"])
    })
  end

  # --- json-builder tests ---

  def test_json_builder
    assert deep_equal(ObsidianStruct.jm("a", 1), { "a" => 1 })
    assert deep_equal(ObsidianStruct.jm("a", 1, "b", 2), { "a" => 1, "b" => 2 })
    assert deep_equal(ObsidianStruct.jt(1, 2, 3), [1, 2, 3])
    assert deep_equal(ObsidianStruct.jt(), [])
  end

end
