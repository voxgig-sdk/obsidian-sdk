# Active entity test

import json
import os
import time

import pytest

from obsidian_sdk.utility.voxgig_struct import voxgig_struct as vs
from obsidian_sdk import ObsidianSDK
from obsidian_sdk.core import helpers
from obsidian_sdk.config import shared_config
from obsidian_sdk.feature.base_feature import ObsidianBaseFeature

_TEST_DIR = os.path.dirname(os.path.abspath(__file__))
from test import runner



# main.kit.test.live.strict is true (the default is true): a live
# request that fails, or a live test missing an input it needs,
# fails the test.
# An account with no record for a test to read skips it either way.
LIVE_STRICT = True


class TestActiveEntity:

    def test_should_create_instance(self):
        testsdk = ObsidianSDK.test(None, None)
        ent = testsdk.Active(None)
        assert ent is not None

    def test_should_refuse_an_invalid_request(self):
        if "validate" not in (shared_config().get("feature") or {}):
            pytest.skip("feature not present in this SDK: validate")
        client = ObsidianSDK.test(
            None, {"feature": {"validate": {"active": True}}})
        with pytest.raises(Exception) as err:
            client.Active(None).load({"content": 1}, None)
        assert "validate_failed" == getattr(err.value, "code", None)

    def test_should_run_basic_flow(self):
        setup = _active_basic_setup(None)
        # Per-op sdk-test-control.json skip — basic test exercises a flow with
        # multiple ops; skipping any one skips the whole flow (steps depend
        # on each other).
        _live = setup.get("live", False)
        for _op in ["patch", "load"]:
            _skip, _reason = runner.is_control_skipped("entityOp", "active." + _op, "live" if _live else "unit")
            if _skip:
                pytest.skip(_reason or "skipped via sdk-test-control.json")
                return
        if setup["live"] and os.environ.get("VOXGIG_GETONLY_GUARD") == "TRUE":
            print("LIVE STEP {\"id\":\"active.patch.0\",\"state\":\"excluded\",\"attempted\":false,\"reason\":\"GET-only live run: needs PATCH /active/\"}")
            return self._run_get_only_flow(setup)

        client = setup["client"]

        # Bootstrap entity data from existing test data.
        active_ref01_data_raw = vs.items(helpers.to_map(
            vs.getpath(setup["data"], "existing.active")))
        active_ref01_data = None
        if len(active_ref01_data_raw) > 0:
            active_ref01_data = helpers.to_map(active_ref01_data_raw[0][1])

        if setup["live"]:
            runner.live_pace()
        # PATCH
        active_ref01_ent = client.Active(None)
        active_ref01_data_pt0_up = {
        }

        active_ref01_markdef_pt0_name = "content"
        active_ref01_markdef_pt0_value = "Mark01-active_ref01_" + str(setup["now"])
        active_ref01_data_pt0_up[active_ref01_markdef_pt0_name] = active_ref01_markdef_pt0_value

        active_ref01_resdata_pt0 = helpers.to_map(runner.entity_data(active_ref01_ent.patch(active_ref01_data_pt0_up, None)))
        assert active_ref01_resdata_pt0 is not None
        assert active_ref01_resdata_pt0[active_ref01_markdef_pt0_name] == active_ref01_markdef_pt0_value

        if setup["live"]:
            runner.live_pace()
        # LOAD
        active_ref01_match_dt0 = {}
        active_ref01_data_dt0_loaded = active_ref01_ent.load(active_ref01_match_dt0, None)
        assert active_ref01_data_dt0_loaded is not None


    def _run_get_only_flow(self, setup):
        client = setup["client"]

        # Bootstrap entity data from existing test data.
        active_ref01_data_raw = vs.items(helpers.to_map(
            vs.getpath(setup["data"], "existing.active")))
        active_ref01_data = None
        if len(active_ref01_data_raw) > 0:
            active_ref01_data = helpers.to_map(active_ref01_data_raw[0][1])

        if setup["live"]:
            runner.live_pace()
        # LOAD
        active_ref01_ent = client.Active(None)
        active_ref01_match_dt0 = {}
        active_ref01_data_dt0_loaded = active_ref01_ent.load(active_ref01_match_dt0, None)
        assert active_ref01_data_dt0_loaded is not None



def _active_basic_setup(extra):
    runner.load_env_local()

    entity_data_file = os.path.join(_TEST_DIR, "../../.sdk/test/entity/active/ActiveTestData.json")
    with open(entity_data_file, "r", encoding="utf-8") as f:
        entity_data_source = f.read()

    entity_data = json.loads(entity_data_source)

    options = {}
    options["entity"] = entity_data.get("existing")

    client = ObsidianSDK.test(options, extra)

    # Generate idmap via transform.
    idmap = vs.transform(
        ["active01", "active02", "active03"],
        {
            "`$PACK`": ["", {
                "`$KEY`": "`$COPY`",
                "`$VAL`": ["`$FORMAT`", "upper", "`$COPY`"],
            }],
        }
    )

    # Whether *_ENTID supplied the idmap, read before env_override consumes
    # it: without it, the ids a live flow binds are the fixture's synthetic ones.
    _entid_env_raw = os.environ.get(
        "OBSIDIAN_TEST_ACTIVE_ENTID")
    _idmap_overridden = _entid_env_raw is not None and _entid_env_raw.strip().startswith("{")

    env = runner.env_override({
        "OBSIDIAN_TEST_ACTIVE_ENTID": idmap,
        "OBSIDIAN_TEST_LIVE": "FALSE",
        "OBSIDIAN_TEST_EXPLAIN": "FALSE",
        "OBSIDIAN_APIKEY": "",
        "OBSIDIAN_SERVER_HOST": "127.0.0.1",
        "OBSIDIAN_SERVER_PORT": "27124",
    })

    idmap_resolved = helpers.to_map(
        env.get("OBSIDIAN_TEST_ACTIVE_ENTID"))
    if idmap_resolved is None:
        idmap_resolved = helpers.to_map(idmap)

    if env.get("OBSIDIAN_TEST_LIVE") == "TRUE":
        merged_opts = vs.merge([
            # FIRST, so the generated fields below win: sdk-test-control.json's
            # test.client.options adds to the live client, it does not
            # redirect it.
            runner.live_client_options(),
            {
                "apikey": env.get("OBSIDIAN_APIKEY"),
                "server": {
                    "host": env.get("OBSIDIAN_SERVER_HOST"),
                    "port": env.get("OBSIDIAN_SERVER_PORT"),
                },
            },
            extra or {},
        ])
        client = ObsidianSDK(helpers.to_map(merged_opts))

    _live = env.get("OBSIDIAN_TEST_LIVE") == "TRUE"
    return {
        "client": client,
        "data": entity_data,
        "idmap": idmap_resolved,
        "env": env,
        "explain": env.get("OBSIDIAN_TEST_EXPLAIN") == "TRUE",
        "live": _live,
        "synthetic_only": _live and not _idmap_overridden,
        "now": int(time.time() * 1000),
    }
