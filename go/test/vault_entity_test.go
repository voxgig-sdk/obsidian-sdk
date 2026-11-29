package sdktest

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
	"time"

	sdk "github.com/voxgig-sdk/obsidian-sdk/go"
	"github.com/voxgig-sdk/obsidian-sdk/go/core"

	vs "github.com/voxgig-sdk/obsidian-sdk/go/utility/struct"
)

// main.kit.test.live.strict is true (the default is true): a live
// request that fails, or a live test missing an input it needs,
// fails the test.
// An account with no record for a test to read skips it either way.
const vaultEntityLiveStrict = true


type vaultFailHook struct {
	sdk.BaseFeature
	unexpected int
}

func (f *vaultFailHook) PreSpec(ctx *sdk.Context) {
	panic("vault hook failed")
}

func (f *vaultFailHook) PreUnexpected(ctx *sdk.Context) {
	f.unexpected++
}

func TestVaultEntity(t *testing.T) {
	t.Run("instance", func(t *testing.T) {
		testsdk := sdk.TestSDK(nil, nil)
		ent := testsdk.Vault(nil)
		if ent == nil {
			t.Fatal("expected non-nil VaultEntity")
		}
	})

	// The entity Stream(action, ...) method runs the op pipeline and
	// returns a channel over result items. With the streaming feature active it
	// yields the feature's incremental output; otherwise it falls back to the
	// materialised list so Stream always yields.
	t.Run("stream", func(t *testing.T) {
		seed := map[string]any{
			"entity": map[string]any{
				"vault": map[string]any{
					"s1": map[string]any{"id": "s1"},
					"s2": map[string]any{"id": "s2"},
					"s3": map[string]any{"id": "s3"},
				},
			},
		}

		// Fallback: streaming inactive -> yields the materialised list items.
		base := sdk.TestSDK(seed, nil)
		var seen []any
		for si := range base.Vault(nil).Stream("list", nil, nil) {
			if si.Err != nil {
				t.Fatalf("stream failed: %v", si.Err)
			}
			seen = append(seen, si.Item)
		}
		if len(seen) != 3 {
			t.Fatalf("expected 3 streamed items, got %d", len(seen))
		}

		// Inbound: streaming active -> yields each item from the feature iterator.
		hasStreaming := false
		if fm, ok := core.SharedConfig()["feature"].(map[string]any); ok {
			_, hasStreaming = fm["streaming"]
		}
		if hasStreaming {
			streamSdk := sdk.TestSDK(seed, map[string]any{
				"feature": map[string]any{"streaming": map[string]any{"active": true}},
			})
			var got []any
			for si := range streamSdk.Vault(nil).Stream("list", nil, nil) {
				if si.Err != nil {
					t.Fatalf("stream failed: %v", si.Err)
				}
				if sub, ok := si.Item.([]any); ok {
					got = append(got, sub...)
				} else {
					got = append(got, si.Item)
				}
			}
			if len(got) != 3 {
				t.Fatalf("expected 3 items via streaming feature, got %d", len(got))
			}
		}
	})

	t.Run("stream-error", func(t *testing.T) {
		offline := map[string]any{"net": map[string]any{"offline": true}}
		var streamerr error
		for si := range sdk.TestSDK(offline, nil).Vault(nil).Stream("list", nil, nil) {
			if si.Err != nil {
				streamerr = si.Err
			}
		}
		if nil == streamerr || !strings.Contains(streamerr.Error(), "offline") {
			t.Fatalf("expected the transport failure as a stream value, got %v", streamerr)
		}

		quiet := map[string]any{"ctrl": map[string]any{"throw": false}}
		for si := range sdk.TestSDK(offline, nil).Vault(nil).Stream("list", nil, quiet) {
			if si.Err != nil {
				t.Fatalf("throw false: expected no error value, got %v", si.Err)
			}
		}

		if fhHasFeature("rbac") {
			denied := sdk.TestSDK(nil, map[string]any{
				"feature": map[string]any{"rbac": map[string]any{"active": true, "deny": true}},
			})
			var denyerr error
			for si := range denied.Vault(nil).Stream("list", nil, nil) {
				if si.Err != nil {
					denyerr = si.Err
				}
			}
			if sdkerr, ok := denyerr.(*core.ObsidianError); !ok || "rbac_denied" != sdkerr.Code {
				t.Fatalf("expected the rbac denial as a stream value, got %v", denyerr)
			}
		}
	})

	t.Run("stream-ctrl", func(t *testing.T) {
		explain := map[string]any{}
		ctrl := map[string]any{"explain": explain}
		for range sdk.TestSDK(nil, nil).Vault(nil).Stream("list", nil, map[string]any{"ctrl": ctrl}) {
		}
		if _, has := ctrl["stream"]; has || 1 != len(ctrl) {
			t.Fatalf("the stream changed the caller's ctrl")
		}
		if 0 == len(explain) {
			t.Fatalf("the caller's explain record was not filled")
		}
	})

	t.Run("unexpected", func(t *testing.T) {
		hook := &vaultFailHook{
			BaseFeature: sdk.BaseFeature{Version: "0.0.1", Name: "failhook", Active: true}}
		client := sdk.TestSDK(nil, map[string]any{"extend": []any{hook}})

		_, err := client.Vault(nil).List(nil, nil)
		if nil == err || !strings.Contains(err.Error(), "hook failed") {
			t.Fatalf("expected the hook's failure, got %v", err)
		}
		if 0 == hook.unexpected {
			t.Fatalf("PreUnexpected did not fire")
		}

		fired := hook.unexpected
		if _, err := client.Vault(nil).List(nil, map[string]any{"throw": false}); nil != err {
			t.Fatalf("throw false: expected no error, got %v", err)
		}
		if fired == hook.unexpected {
			t.Fatalf("throw false: PreUnexpected did not fire")
		}
	})

	t.Run("validate", func(t *testing.T) {
		if !fhHasFeature("validate") {
			t.Skip("feature not present in this SDK: validate")
		}
		client := sdk.TestSDK(nil, map[string]any{
			"feature": map[string]any{"validate": map[string]any{"active": true}},
		})
		_, err := client.Vault(nil).List(map[string]any{"content": 1}, nil)
		if sdkerr, ok := err.(*core.ObsidianError); !ok || "validate_failed" != sdkerr.Code {
			t.Fatalf("expected validate_failed, got %v", err)
		}
	})

	t.Run("basic", func(tt *testing.T) {
		var t testing.TB = tt
		setup := vaultBasicSetup(nil)
		// Per-op sdk-test-control.json skip — basic test exercises a flow
		// with multiple ops; skipping any op skips the whole flow.
		_mode := "unit"
		if setup.live {
			_mode = "live"
		}
		for _, _op := range []string{"list", "patch", "load"} {
			if _shouldSkip, _reason := isControlSkipped("entityOp", "vault." + _op, _mode); _shouldSkip {
				if _reason == "" {
					_reason = "skipped via sdk-test-control.json"
				}
				t.Skip(_reason)
				return
			}
		}
		if setup.live && os.Getenv("VOXGIG_GETONLY_GUARD") == "TRUE" {
			t.Log("LIVE STEP {\"id\":\"vault.patch.1\",\"state\":\"excluded\",\"attempted\":false,\"reason\":\"GET-only live run: needs PATCH /vault/{filename}\"}")
		client := setup.client
		_ = client
		if setup.live {
			var _liveId any
			if !setup.syntheticOnly {
				_liveId = setup.idmap["vault01"]
			}
			livePace()
			liveExisting(t, vaultEntityLiveStrict, setup.data, "vault", "id", _liveId,
				func() (any, error) {
					return client.Vault(nil).List(map[string]any{}, nil)
				})
		}

		// Bootstrap entity data from existing test data (no create step in flow).
		vaultRef01DataRaw := vs.Items(core.ToMapAny(vs.GetPath(setup.data, "existing.vault")))
		var vaultRef01Data map[string]any
		if len(vaultRef01DataRaw) > 0 {
			vaultRef01Data = core.ToMapAny(vaultRef01DataRaw[0][1])
		}
		// Discard guards against Go's unused-var check when the flow's steps
		// happen not to consume the bootstrap data (e.g. list-only flows).
		_ = vaultRef01Data

		if setup.live {
			livePace()
		}
		// LIST
		vaultRef01Ent := client.Vault(nil)
		vaultRef01Match := map[string]any{}

		vaultRef01ListResult, err := vaultRef01Ent.List(vaultRef01Match, nil)
		if err != nil {
			t.Fatalf("list failed: %v", err)
		}
		_, vaultRef01ListOk := vaultRef01ListResult.([]any)
		if !vaultRef01ListOk {
			t.Fatalf("expected list result to be an array, got %T", vaultRef01ListResult)
		}

		if setup.live {
			livePace()
		}
		// LOAD
		vaultRef01MatchDt0 := map[string]any{
			"id": vaultRef01Data["id"],
		}
		vaultRef01DataDt0Loaded, err := vaultRef01Ent.Load(vaultRef01MatchDt0, nil)
		if err != nil {
			t.Fatalf("load failed: %v", err)
		}
		vaultRef01DataDt0LoadResult := core.ToMapAny(entityData(vaultRef01DataDt0Loaded))
		if vaultRef01DataDt0LoadResult == nil {
			t.Fatal("expected load result to be a map")
		}
		if !setup.live && !liveSameId(vaultRef01DataDt0LoadResult["id"], vaultRef01Data["id"]) {
			t.Fatal("expected load result id to match")
		}

		return
		}

		if setup.live {
			liveMiss(t, vaultEntityLiveStrict, "Live entity test blocked: %s", "the flow updates a vault record it did not create")
		}
		client := setup.client
		_ = client

		// Bootstrap entity data from existing test data (no create step in flow).
		vaultRef01DataRaw := vs.Items(core.ToMapAny(vs.GetPath(setup.data, "existing.vault")))
		var vaultRef01Data map[string]any
		if len(vaultRef01DataRaw) > 0 {
			vaultRef01Data = core.ToMapAny(vaultRef01DataRaw[0][1])
		}
		// Discard guards against Go's unused-var check when the flow's steps
		// happen not to consume the bootstrap data (e.g. list-only flows).
		_ = vaultRef01Data

		if setup.live {
			livePace()
		}
		// LIST
		vaultRef01Ent := client.Vault(nil)
		vaultRef01Match := map[string]any{}

		vaultRef01ListResult, err := vaultRef01Ent.List(vaultRef01Match, nil)
		if err != nil {
			t.Fatalf("list failed: %v", err)
		}
		_, vaultRef01ListOk := vaultRef01ListResult.([]any)
		if !vaultRef01ListOk {
			t.Fatalf("expected list result to be an array, got %T", vaultRef01ListResult)
		}

		if setup.live {
			livePace()
		}
		// PATCH
		vaultRef01DataPt0Up := map[string]any{
			"id": vaultRef01Data["id"],
		}

		vaultRef01MarkdefPt0Name := "content"
		vaultRef01MarkdefPt0Value := fmt.Sprintf("Mark01-vault_ref01_%d", setup.now)
		vaultRef01DataPt0Up[vaultRef01MarkdefPt0Name] = vaultRef01MarkdefPt0Value

		vaultRef01ResdataPt0Result, err := vaultRef01Ent.Patch(vaultRef01DataPt0Up, nil)
		if err != nil {
			t.Fatalf("patch failed: %v", err)
		}
		vaultRef01ResdataPt0 := core.ToMapAny(entityData(vaultRef01ResdataPt0Result))
		if vaultRef01ResdataPt0 == nil {
			t.Fatal("expected patch result to be a map")
		}
		if !setup.live && !liveSameId(vaultRef01ResdataPt0["id"], vaultRef01DataPt0Up["id"]) {
			t.Fatal("expected patch result id to match")
		}
		if vaultRef01ResdataPt0[vaultRef01MarkdefPt0Name] != vaultRef01MarkdefPt0Value {
			t.Fatalf("expected %s to be updated, got %v", vaultRef01MarkdefPt0Name, vaultRef01ResdataPt0[vaultRef01MarkdefPt0Name])
		}

		if setup.live {
			livePace()
		}
		// LOAD
		vaultRef01MatchDt0 := map[string]any{
			"id": vaultRef01Data["id"],
		}
		vaultRef01DataDt0Loaded, err := vaultRef01Ent.Load(vaultRef01MatchDt0, nil)
		if err != nil {
			t.Fatalf("load failed: %v", err)
		}
		vaultRef01DataDt0LoadResult := core.ToMapAny(entityData(vaultRef01DataDt0Loaded))
		if vaultRef01DataDt0LoadResult == nil {
			t.Fatal("expected load result to be a map")
		}
		if !setup.live && !liveSameId(vaultRef01DataDt0LoadResult["id"], vaultRef01Data["id"]) {
			t.Fatal("expected load result id to match")
		}

	})
}

func vaultBasicSetup(extra map[string]any) *entityTestSetup {
	loadEnvLocal()

	_, filename, _, _ := runtime.Caller(0)
	dir := filepath.Dir(filename)

	entityDataFile := filepath.Join(dir, "..", "..", ".sdk", "test", "entity", "vault", "VaultTestData.json")

	entityDataSource, err := os.ReadFile(entityDataFile)
	if err != nil {
		panic("failed to read vault test data: " + err.Error())
	}

	var entityData map[string]any
	if err := json.Unmarshal(entityDataSource, &entityData); err != nil {
		panic("failed to parse vault test data: " + err.Error())
	}

	options := map[string]any{}
	options["entity"] = entityData["existing"]

	client := sdk.TestSDK(options, extra)

	// Generate idmap via transform, matching TS pattern.
	idmap, _ := vs.Transform(
		[]any{"vault01", "vault02", "vault03"},
		map[string]any{
			"`$PACK`": []any{"", map[string]any{
				"`$KEY`": "`$COPY`",
				"`$VAL`": []any{"`$FORMAT`", "upper", "`$COPY`"},
			}},
		},
	)

	// Whether *_ENTID supplied the idmap, read before envOverride consumes it:
	// without it, the ids a live flow binds are the fixture's synthetic ones.
	entidEnvRaw := os.Getenv("OBSIDIAN_TEST_VAULT_ENTID")
	idmapOverridden := entidEnvRaw != "" && strings.HasPrefix(strings.TrimSpace(entidEnvRaw), "{")

	env := envOverride(map[string]any{
		"OBSIDIAN_TEST_VAULT_ENTID": idmap,
		"OBSIDIAN_TEST_LIVE":      "FALSE",
		"OBSIDIAN_TEST_EXPLAIN":   "FALSE",
		"OBSIDIAN_APIKEY":         "",
		"OBSIDIAN_SERVER_HOST": "127.0.0.1",
		"OBSIDIAN_SERVER_PORT": "27124",
	})

	idmapResolved := core.ToMapAny(env["OBSIDIAN_TEST_VAULT_ENTID"])
	if idmapResolved == nil {
		idmapResolved = core.ToMapAny(idmap)
	}

	if env["OBSIDIAN_TEST_LIVE"] == "TRUE" {
		// An empty map, not a nil one: Merge returns nil when its last entry
		// is nil, and BasicSetup is normally called with no extras - so a
		// bare nil silently discarded the apikey and server values below.
		extraOpts := extra
		if extraOpts == nil {
			extraOpts = map[string]any{}
		}

		mergedOpts := vs.Merge([]any{
			// liveClientOptions() FIRST, so the generated fields below win:
			// sdk-test-control.json's test.client.options adds to the live
			// client, it does not redirect it.
			liveClientOptions(),
			map[string]any{
				"apikey": env["OBSIDIAN_APIKEY"],
				"server": map[string]any{
					"host": env["OBSIDIAN_SERVER_HOST"],
					"port": env["OBSIDIAN_SERVER_PORT"],
				},
			},
			extraOpts,
		})
		client = newClient(core.ToMapAny(mergedOpts))
	}

	live := env["OBSIDIAN_TEST_LIVE"] == "TRUE"
	return &entityTestSetup{
		client:        client,
		data:          entityData,
		idmap:         idmapResolved,
		env:           env,
		explain:       env["OBSIDIAN_TEST_EXPLAIN"] == "TRUE",
		live:          live,
		syntheticOnly: live && !idmapOverridden,
		now:           time.Now().UnixMilli(),
	}
}
