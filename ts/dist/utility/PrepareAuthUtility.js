"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prepareAuth = prepareAuth;
const ParamUtility_1 = require("./ParamUtility");
const CRED_name = 'authorization';
const OPTION_apikey = 'apikey';
const OPTION_secret = 'secret';
const NOTFOUND = '__NOTFOUND__';
// The client's `auth.name` option, when set, replaces the name the API declares.
function credName(name) {
    return 'string' === typeof name && '' !== name ? name.toLowerCase() : CRED_name;
}
function prepareAuth(ctx) {
    const utility = ctx.utility;
    const struct = utility.struct;
    const getprop = struct.getprop;
    const setprop = struct.setprop;
    const delprop = struct.delprop;
    const client = ctx.client;
    const spec = ctx.spec;
    if (null == spec) {
        return ctx.error('auth_no_spec', 'Expected context spec property to be defined.');
    }
    const headers = spec.headers;
    const options = client.options();
    const named = [CRED_name, credName(options.auth?.name)];
    const own = (0, ParamUtility_1.callArgs)(ctx, 'header')
        .filter((arg) => null != arg.val && named.includes(arg.wire.toLowerCase()));
    if (0 < own.length) {
        // A redirect to another origin drops what the registry knows.
        for (const arg of own)
            utility.cleanAdd(ctx, struct.stringify(arg.val));
        return spec;
    }
    // Public APIs that need no auth omit the options.auth block entirely.
    if (null == options.auth) {
        delprop(headers, CRED_name);
        return spec;
    }
    const prefix = options.auth.prefix;
    const name = credName(options.auth.name);
    // A credential left under the declared name would travel beside the renamed one.
    if (CRED_name !== name) {
        delprop(headers, CRED_name);
    }
    const apikey = getprop(options, OPTION_apikey, NOTFOUND);
    if (NOTFOUND === apikey || null == apikey || '' === apikey) {
        delprop(headers, name);
    }
    else {
        // A raw credential (empty prefix, e.g. an apiKey scheme) must go in
        // as-is; only a non-empty prefix (Bearer/Basic/OAuth) is space-joined.
        setprop(headers, name, prefix ? prefix + ' ' + apikey : apikey);
    }
    return spec;
}
//# sourceMappingURL=PrepareAuthUtility.js.map