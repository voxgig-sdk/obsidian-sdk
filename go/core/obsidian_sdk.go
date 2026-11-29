package core

import (
	"encoding/json"
	"fmt"
	"strings"

	vs "github.com/voxgig-sdk/obsidian-sdk/go/utility/struct"
)

type ObsidianSDK struct {
	Mode     string
	options  map[string]any
	utility  *Utility
	Features []Feature
	rootctx  *Context
}

func NewObsidianSDK(options map[string]any) (*ObsidianSDK, error) {
	sdk := &ObsidianSDK{
		Mode:     "live",
		Features: []Feature{},
	}

	sdk.utility = NewUtility()

	config := SharedConfig()

	sdk.rootctx = sdk.utility.MakeContext(map[string]any{
		"client":  sdk,
		"utility": sdk.utility,
		"config":  config,
		"options": options,
		"shared":  map[string]any{},
	}, nil)

	opts, err := sdk.utility.MakeOptions(sdk.rootctx)
	if err != nil {
		return nil, err
	}
	sdk.options = opts

	if vs.GetPath(sdk.options, []any{"feature", "test", "active"}) == true {
		sdk.Mode = "test"
	}

	sdk.rootctx.Options = sdk.options

	// Add features in the resolved order (MakeOptions puts an explicit array
	// order first, else defaults to test-first). Ordering matters: the `test`
	// feature installs the base mock transport and the features whose model
	// declares `transport: 'wrap'` wrap whatever is current, so `test`
	// must be added before them to sit at the base of the chain.
	featureOpts := ToMapAny(vs.GetProp(sdk.options, "feature"))
	active := func(fname string) bool {
		ab, _ := ToMapAny(featureOpts[fname])["active"].(bool)
		return ab
	}
	// An extend feature is active by its option, else by its own flag.
	extActive := func(feat Feature) bool {
		if ab, ok := ToMapAny(featureOpts[feat.GetName()])["active"].(bool); ok {
			return ab
		}
		return feat.GetActive()
	}

	var extList []any
	if el, ok := vs.GetProp(sdk.options, "extend").([]any); ok {
		extList = el
	}
	carried := func(fname string) Feature {
		for _, f := range extList {
			if feat, ok := f.(Feature); ok && feat.GetName() == fname {
				return feat
			}
		}
		return nil
	}

	placed := map[Feature]bool{}
	if featureOpts != nil {
		if fo, ok := vs.GetPath(sdk.options, []any{"__derived__", "featureorder"}).([]any); ok {
			for _, n := range fo {
				fname, _ := n.(string)
				if !active(fname) {
					continue
				}
				gen := makeFeature(fname)
				// An active name with no generated class is legal when an
				// extend-supplied instance carries that name (station's adopt
				// path): the instance takes the slot the order gives its name.
				if gen == nil || gen.GetName() != fname {
					if feat := carried(fname); feat != nil {
						placed[feat] = true
						sdk.utility.FeatureAdd(sdk.rootctx, feat)
						continue
					}
				}
				sdk.utility.FeatureAdd(sdk.rootctx, gen)
			}
		}
	}

	for _, f := range extList {
		if feat, ok := f.(Feature); ok && !placed[feat] && extActive(feat) {
			sdk.utility.FeatureAdd(sdk.rootctx, feat)
		}
	}

	// Initialize features.
	for _, f := range sdk.Features {
		sdk.utility.FeatureInit(sdk.rootctx, f)
	}

	sdk.utility.FeatureHook(sdk.rootctx, "PostConstruct")

	return sdk, nil
}

// The client holds the credential in its options, so a print or a JSON dump
// carries the name alone. Value receivers: a dereferenced client prints the
// same way.
func (sdk ObsidianSDK) String() string {
	return "Obsidian " + vs.Jsonify(map[string]any{"name": "Obsidian"},
		map[string]any{"indent": 0})
}

func (sdk ObsidianSDK) GoString() string {
	return sdk.String()
}

func (sdk ObsidianSDK) MarshalJSON() ([]byte, error) {
	return json.Marshal(map[string]any{"name": "Obsidian"})
}

func (sdk *ObsidianSDK) OptionsMap() map[string]any {
	out := vs.Clone(sdk.options)
	if om, ok := out.(map[string]any); ok {
		return om
	}
	return map[string]any{}
}

func (sdk *ObsidianSDK) GetUtility() *Utility {
	return CopyUtility(sdk.utility)
}

func (sdk *ObsidianSDK) GetRootCtx() *Context {
	return sdk.rootctx
}

func (sdk *ObsidianSDK) Prepare(fetchargs map[string]any) (map[string]any, error) {
	utility := sdk.utility

	if fetchargs == nil {
		fetchargs = map[string]any{}
	}

	var ctrl map[string]any
	if c := vs.GetProp(fetchargs, "ctrl"); c != nil {
		if cm, ok := c.(map[string]any); ok {
			ctrl = cm
		}
	}
	if ctrl == nil {
		ctrl = map[string]any{}
	}

	ctx := utility.MakeContext(map[string]any{
		"opname": "prepare",
		"ctrl":   ctrl,
	}, sdk.rootctx)

	options := sdk.options

	path, _ := vs.GetProp(fetchargs, "path").(string)
	method, _ := vs.GetProp(fetchargs, "method").(string)
	if method == "" {
		method = "GET"
	}
	method = strings.ToUpper(method)

	allowMethodVal := vs.GetPath(options, []any{"allow", "method"})
	if !Allowed(allowMethodVal, method) {
		allowMethod, _ := allowMethodVal.(string)
		return nil, ctx.MakeError("spec_method_allow",
			"Method \""+method+"\" not allowed by SDK option allow.method value: \""+allowMethod+"\"")
	}

	params := ToMapAny(vs.GetProp(fetchargs, "params"))
	if params == nil {
		params = map[string]any{}
	}
	query := ToMapAny(vs.GetProp(fetchargs, "query"))
	if query == nil {
		query = map[string]any{}
	}

	headers := utility.PrepareHeaders(ctx)

	base, _ := vs.GetProp(options, "base").(string)
	prefix, _ := vs.GetProp(options, "prefix").(string)
	suffix, _ := vs.GetProp(options, "suffix").(string)

	ctx.Spec = NewSpec(map[string]any{
		"base":    base,
		"prefix":  prefix,
		"suffix":  suffix,
		"path":    path,
		"method":  method,
		"params":  params,
		"query":   query,
		"headers": headers,
		"body":    vs.GetProp(fetchargs, "body"),
		"step":    "start",
	})

	// Merge user-provided headers.
	if uh := vs.GetProp(fetchargs, "headers"); uh != nil {
		if uhm, ok := uh.(map[string]any); ok {
			for k, v := range uhm {
				ctx.Spec.Headers[k] = v
			}
		}
	}

	// A raw request has no point to declare its response type, so it asks
	// for the JSON it reads: an API that negotiates on Accept otherwise
	// answers in its own default format. A caller's own accept wins.
	hasAccept := false
	for k := range ctx.Spec.Headers {
		if strings.ToLower(k) == "accept" {
			hasAccept = true
			break
		}
	}
	if !hasAccept {
		ctx.Spec.Headers["accept"] = "application/json"
	}

	_, err := utility.PrepareAuth(ctx)
	if err != nil {
		return nil, err
	}

	return utility.MakeFetchDef(ctx)
}

// Raw endpoint access is operator-controllable, like every entity op.
// Blocking it means denying BOTH the 'direct' and 'graphql' tokens, since
// either one reaches the same endpoint.
func (sdk *ObsidianSDK) Direct(fetchargs map[string]any) (map[string]any, error) {
	if !sdk.opAllowed("direct") {
		return sdk.opDenied("direct"), nil
	}

	return sdk.rawRequest(fetchargs)
}

// Is this raw-access op permitted by the SDK's allow.op option?
func (sdk *ObsidianSDK) opAllowed(op string) bool {
	return Allowed(vs.GetPath(sdk.options, []any{"allow", "op"}), op)
}

func (sdk *ObsidianSDK) opDenied(op string) map[string]any {
	allowOp, _ := vs.GetPath(sdk.options, []any{"allow", "op"}).(string)
	return map[string]any{
		"ok": false,
		"err": fmt.Errorf("ObsidianSDK: %s: operation not allowed by"+
			" SDK option allow.op value: \"%s\"", op, allowOp),
	}
}

// Ungated request path shared by Direct and Graphql, each of which checks
// its own allow.op token first. Unexported, rather than a flag on fetchargs:
// a caller-supplied marker would let anyone opt straight back out of the
// gate by passing it.
func (sdk *ObsidianSDK) rawRequest(fetchargs map[string]any) (map[string]any, error) {
	utility := sdk.utility

	fetchdef, err := sdk.Prepare(fetchargs)
	if err != nil {
		return map[string]any{"ok": false, "err": sdk.cleanErr(sdk.rootctx, err)}, nil
	}

	if fetchargs == nil {
		fetchargs = map[string]any{}
	}

	var ctrl map[string]any
	if c := vs.GetProp(fetchargs, "ctrl"); c != nil {
		if cm, ok := c.(map[string]any); ok {
			ctrl = cm
		}
	}
	if ctrl == nil {
		ctrl = map[string]any{}
	}

	ctx := utility.MakeContext(map[string]any{
		"opname": "direct",
		"ctrl":   ctrl,
	}, sdk.rootctx)

	url, _ := fetchdef["url"].(string)
	fetched, fetchErr := utility.Fetcher(ctx, url, fetchdef)

	if fetchErr != nil {
		return map[string]any{"ok": false, "err": sdk.cleanErr(ctx, fetchErr)}, nil
	}

	if fetched == nil {
		return map[string]any{
			"ok":  false,
			"err": ctx.MakeError("direct_no_response", "response: undefined"),
		}, nil
	}

	if fm, ok := fetched.(map[string]any); ok {
		status := ToInt(vs.GetProp(fm, "status"))
		headers := vs.GetProp(fm, "headers")

		// No-body responses (204, 304) and explicit zero content-length
		// must skip JSON parsing — calling json() on an empty body errors.
		var contentLength string
		if hm, ok := headers.(map[string]any); ok {
			if cl, ok := hm["content-length"]; ok {
				contentLength = fmt.Sprintf("%v", cl)
			}
		}
		noBody := status == 204 || status == 304 || contentLength == "0"

		var jsonData any
		var bodyErr error
		if !noBody {
			if jf := vs.GetProp(fm, "json"); jf != nil {
				if f, ok := jf.(func() any); ok {
					jsonData = f()
				}
			}
			if unreadable, _ := vs.GetProp(fm, "unreadable").(bool); unreadable {
				var failed error
				if status < 200 || status >= 300 {
					failed = ctx.MakeError("request_status",
						fmt.Sprintf("request: %d: %v", status, vs.GetProp(fm, "statusText")))
				}
				bodyErr = UnreadableBody(ctx, status, headers, vs.GetProp(fm, "body"),
					fetchdef["headers"], failed)
			}
		}

		out := map[string]any{
			"ok":      bodyErr == nil && status >= 200 && status < 300,
			"status":  status,
			"headers": headers,
			"data":    jsonData,
		}
		if bodyErr != nil {
			out["err"] = sdk.cleanErr(ctx, bodyErr)
		}
		return out, nil
	}

	return map[string]any{"ok": false, "err": ctx.MakeError("direct_invalid", "invalid response type")}, nil
}

// A raw request returns its error rather than passing it through MakeError.
func (sdk *ObsidianSDK) cleanErr(ctx *Context, err error) error {
	if cleaned, ok := sdk.utility.Clean(ctx, err).(error); ok {
		return cleaned
	}
	return err
}

func (sdk *ObsidianSDK) Graphql(
	query string, variables map[string]any, ctrl map[string]any,
) (map[string]any, error) {
	if !sdk.opAllowed("graphql") {
		return sdk.opDenied("graphql"), nil
	}

	if variables == nil {
		variables = map[string]any{}
	}
	if ctrl == nil {
		ctrl = map[string]any{}
	}

	res, err := sdk.rawRequest(map[string]any{
		"method":  "POST",
		"headers": map[string]any{"content-type": "application/json"},
		"body":    map[string]any{"query": query, "variables": variables},
		"ctrl":    ctrl,
	})

	if err != nil {
		return res, err
	}

	// Errors are read BEFORE any status check: a GraphQL parse or validation
	// failure comes back as HTTP 400 carrying the standard { errors: [...] }
	// body, and the raw path represents a non-2xx as ok:false with no err —
	// so returning early on status would discard the server's own
	// diagnostics, which are the only useful part of that response.
	errors, _ := vs.GetPath(res, []any{"data", "errors"}).([]any)

	if 0 < len(errors) {
		msg, _ := vs.GetProp(errors[0], "message").(string)
		if msg == "" {
			msg = "graphql error"
		}
		res["ok"] = false
		res["err"] = fmt.Errorf("ObsidianSDK: graphql: %s", msg)
		res["graphql"] = errors
	}

	return res, nil
}


// Active returns a Active entity bound to this client.
// Idiomatic usage: client.Active(nil).List(nil, nil) or
// client.Active(nil).Load(map[string]any{"id": ...}, nil).
func (sdk *ObsidianSDK) Active(data map[string]any) ObsidianEntityBase {
	return NewActiveEntityFunc(sdk, data)
}


// Command returns a Command entity bound to this client.
// Idiomatic usage: client.Command(nil).List(nil, nil) or
// client.Command(nil).Load(map[string]any{"id": ...}, nil).
func (sdk *ObsidianSDK) Command(data map[string]any) ObsidianEntityBase {
	return NewCommandEntityFunc(sdk, data)
}


// Mcp returns a Mcp entity bound to this client.
// Idiomatic usage: client.Mcp(nil).List(nil, nil) or
// client.Mcp(nil).Load(map[string]any{"id": ...}, nil).
func (sdk *ObsidianSDK) Mcp(data map[string]any) ObsidianEntityBase {
	return NewMcpEntityFunc(sdk, data)
}


// ObsidianLocalRest returns a ObsidianLocalRest entity bound to this client.
// Idiomatic usage: client.ObsidianLocalRest(nil).List(nil, nil) or
// client.ObsidianLocalRest(nil).Load(map[string]any{"id": ...}, nil).
func (sdk *ObsidianSDK) ObsidianLocalRest(data map[string]any) ObsidianEntityBase {
	return NewObsidianLocalRestEntityFunc(sdk, data)
}


// Open returns a Open entity bound to this client.
// Idiomatic usage: client.Open(nil).List(nil, nil) or
// client.Open(nil).Load(map[string]any{"id": ...}, nil).
func (sdk *ObsidianSDK) Open(data map[string]any) ObsidianEntityBase {
	return NewOpenEntityFunc(sdk, data)
}


// Openapi returns a Openapi entity bound to this client.
// Idiomatic usage: client.Openapi(nil).List(nil, nil) or
// client.Openapi(nil).Load(map[string]any{"id": ...}, nil).
func (sdk *ObsidianSDK) Openapi(data map[string]any) ObsidianEntityBase {
	return NewOpenapiEntityFunc(sdk, data)
}


// Search returns a Search entity bound to this client.
// Idiomatic usage: client.Search(nil).List(nil, nil) or
// client.Search(nil).Load(map[string]any{"id": ...}, nil).
func (sdk *ObsidianSDK) Search(data map[string]any) ObsidianEntityBase {
	return NewSearchEntityFunc(sdk, data)
}


// System returns a System entity bound to this client.
// Idiomatic usage: client.System(nil).List(nil, nil) or
// client.System(nil).Load(map[string]any{"id": ...}, nil).
func (sdk *ObsidianSDK) System(data map[string]any) ObsidianEntityBase {
	return NewSystemEntityFunc(sdk, data)
}


// Tag returns a Tag entity bound to this client.
// Idiomatic usage: client.Tag(nil).List(nil, nil) or
// client.Tag(nil).Load(map[string]any{"id": ...}, nil).
func (sdk *ObsidianSDK) Tag(data map[string]any) ObsidianEntityBase {
	return NewTagEntityFunc(sdk, data)
}


// Vault returns a Vault entity bound to this client.
// Idiomatic usage: client.Vault(nil).List(nil, nil) or
// client.Vault(nil).Load(map[string]any{"id": ...}, nil).
func (sdk *ObsidianSDK) Vault(data map[string]any) ObsidianEntityBase {
	return NewVaultEntityFunc(sdk, data)
}



func TestSDK(testopts map[string]any, sdkopts map[string]any) *ObsidianSDK {
	if sdkopts == nil {
		sdkopts = map[string]any{}
	}
	sdkopts = vs.Clone(sdkopts).(map[string]any)

	if testopts == nil {
		testopts = map[string]any{}
	}
	testopts = vs.Clone(testopts).(map[string]any)
	testopts["active"] = true

	vs.SetPath(sdkopts, []any{"feature", "test"}, testopts)

	sdk, err := NewObsidianSDK(sdkopts)
	if err != nil {
		// Test mode fills every server variable, so only a custom makeOptions refuses.
		panic(err)
	}
	sdk.Mode = "test"

	return sdk
}
