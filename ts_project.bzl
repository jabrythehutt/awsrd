load("@aspect_rules_ts//ts:defs.bzl", _ts_project = "ts_project")

def ts_project(name, resolve_json_module = True, declaration = True, source_map = True, tsconfig = "//:tsconfig", deps = [], **kwargs):
    _ts_project(
        name = name,
        source_map = source_map,
        resolve_json_module = resolve_json_module,
        declaration = declaration,
        tsconfig = tsconfig,
        deps = deps + ["//:node_modules/tslib", "//:node_modules/@types/node", "//:node_modules/@types/jest"],
        **kwargs,
    )
