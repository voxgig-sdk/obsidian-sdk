-- Active entity test

local json = require("dkjson")
local vs = require("utility.struct.struct")
local sdk = require("obsidian_sdk")
local helpers = require("core.helpers")
local runner = require("test.runner")

local _test_dir = debug.getinfo(1, "S").source:match("^@(.+/)")  or "./"

-- main.kit.test.live.strict is true (the default is true): a live
-- request that fails, or a live test missing an input it needs,
-- fails the test.
-- An account with no record for a test to read skips it either way.
local LIVE_STRICT = true


describe("ActiveEntity", function()
  it("should create instance", function()
    local testsdk = sdk.test(nil, nil)
    local ent = testsdk:Active(nil)
    assert.is_not_nil(ent)
  end)

  it("should refuse an invalid request", function()
    local config = require("config_shared")()
    if type(config.feature) ~= "table" or config.feature.validate == nil then
      pending("feature not present in this SDK: validate")
      return
    end
    local client = sdk.test(nil, { feature = { validate = { active = true } } })
    local _, err = client:Active(nil):load({ ["content"] = 1 }, nil)
    assert.are.equal("validate_failed", type(err) == "table" and err.code or nil)
  end)

  it("should run basic flow", function()
    local setup = active_basic_setup(nil)
    -- Per-op sdk-test-control.json skip.
    local _live = setup.live or false
    for _, _op in ipairs({"patch", "load"}) do
      local _should_skip, _reason = runner.is_control_skipped("entityOp", "active." .. _op, _live and "live" or "unit")
      if _should_skip then
        pending(_reason or "skipped via sdk-test-control.json")
        return
      end
    end
    if setup.live and os.getenv("VOXGIG_GETONLY_GUARD") == "TRUE" then
      print("LIVE STEP {\"id\":\"active.patch.0\",\"state\":\"excluded\",\"attempted\":false,\"reason\":\"GET-only live run: needs PATCH /active/\"}")
    local client = setup.client

    -- Bootstrap entity data from existing test data.
    local active_ref01_data_raw = vs.items(helpers.to_map(
      vs.getpath(setup.data, "existing.active")))
    local active_ref01_data = nil
    if #active_ref01_data_raw > 0 then
      active_ref01_data = helpers.to_map(active_ref01_data_raw[1][2])
    end

    if setup.live then
      runner.live_pace()
    end
    -- LOAD
    local active_ref01_ent = client:Active(nil)
    local active_ref01_match_dt0 = {}
    local active_ref01_data_dt0_loaded, err = active_ref01_ent:load(active_ref01_match_dt0, nil)
    assert.is_nil(err)
    assert.is_not_nil(active_ref01_data_dt0_loaded)

      return
    end

    local client = setup.client

    -- Bootstrap entity data from existing test data.
    local active_ref01_data_raw = vs.items(helpers.to_map(
      vs.getpath(setup.data, "existing.active")))
    local active_ref01_data = nil
    if #active_ref01_data_raw > 0 then
      active_ref01_data = helpers.to_map(active_ref01_data_raw[1][2])
    end

    if setup.live then
      runner.live_pace()
    end
    -- PATCH
    local active_ref01_ent = client:Active(nil)
    local active_ref01_data_pt0_up = {
    }

    local active_ref01_markdef_pt0_name = "content"
    local active_ref01_markdef_pt0_value = "Mark01-active_ref01_" .. tostring(setup.now)
    active_ref01_data_pt0_up[active_ref01_markdef_pt0_name] = active_ref01_markdef_pt0_value

    local active_ref01_resdata_pt0_result, err = active_ref01_ent:patch(active_ref01_data_pt0_up, nil)
    assert.is_nil(err)
    local active_ref01_resdata_pt0 = helpers.to_map(type(active_ref01_resdata_pt0_result) == 'table' and active_ref01_resdata_pt0_result.data_get and active_ref01_resdata_pt0_result:data_get() or active_ref01_resdata_pt0_result)
    assert.is_not_nil(active_ref01_resdata_pt0)
    assert.are.equal(active_ref01_resdata_pt0[active_ref01_markdef_pt0_name], active_ref01_markdef_pt0_value)

    if setup.live then
      runner.live_pace()
    end
    -- LOAD
    local active_ref01_match_dt0 = {}
    local active_ref01_data_dt0_loaded, err = active_ref01_ent:load(active_ref01_match_dt0, nil)
    assert.is_nil(err)
    assert.is_not_nil(active_ref01_data_dt0_loaded)

  end)
end)

function active_basic_setup(extra)
  runner.load_env_local()

  local entity_data_file = _test_dir .. "../../.sdk/test/entity/active/ActiveTestData.json"
  local f = io.open(entity_data_file, "r")
  if f == nil then
    error("failed to read active test data: " .. entity_data_file)
  end
  local entity_data_source = f:read("*a")
  f:close()

  local entity_data = json.decode(entity_data_source)

  local options = {}
  options["entity"] = entity_data["existing"]

  local client = sdk.test(options, extra)

  -- Generate idmap via transform.
  local idmap = vs.transform(
    { "active01", "active02", "active03" },
    {
      ["`$PACK`"] = { "", {
        ["`$KEY`"] = "`$COPY`",
        ["`$VAL`"] = { "`$FORMAT`", "upper", "`$COPY`" },
      }},
    }
  )

  -- Whether *_ENTID supplied the idmap, read before env_override consumes
  -- it: without it, the ids a live flow binds are the fixture's synthetic ones.
  local entid_env_raw = os.getenv("OBSIDIAN_TEST_ACTIVE_ENTID")
  local idmap_overridden = entid_env_raw ~= nil and entid_env_raw:match("^%s*{") ~= nil

  local env = runner.env_override({
    ["OBSIDIAN_TEST_ACTIVE_ENTID"] = idmap,
    ["OBSIDIAN_TEST_LIVE"] = "FALSE",
    ["OBSIDIAN_TEST_EXPLAIN"] = "FALSE",
    ["OBSIDIAN_APIKEY"] = "",
    ["OBSIDIAN_SERVER_HOST"] = "127.0.0.1",
    ["OBSIDIAN_SERVER_PORT"] = "27124",
  })

  local idmap_resolved = helpers.to_map(
    env["OBSIDIAN_TEST_ACTIVE_ENTID"])
  if idmap_resolved == nil then
    idmap_resolved = helpers.to_map(idmap)
  end

  if env["OBSIDIAN_TEST_LIVE"] == "TRUE" then
    local merged_opts = vs.merge({
      -- FIRST, so the generated fields below win: sdk-test-control.json's
      -- test.client.options adds to the live client, it does not redirect it.
      runner.live_client_options(),
      {
        apikey = env["OBSIDIAN_APIKEY"],
        server = {
          ["host"] = env["OBSIDIAN_SERVER_HOST"],
          ["port"] = env["OBSIDIAN_SERVER_PORT"],
        },
      },
      extra or {},
    })
    client = sdk.new(helpers.to_map(merged_opts))
  end

  local live = env["OBSIDIAN_TEST_LIVE"] == "TRUE"
  return {
    client = client,
    data = entity_data,
    idmap = idmap_resolved,
    env = env,
    explain = env["OBSIDIAN_TEST_EXPLAIN"] == "TRUE",
    live = live,
    synthetic_only = live and not idmap_overridden,
    now = os.time() * 1000,
  }
end
