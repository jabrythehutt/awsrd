load("@aspect_rules_esbuild//esbuild:defs.bzl", "esbuild")


def to_module_name(lib, prefix = "//:node_modules/"):
    return lib.replace(prefix, "")

def to_externals(external_libs):
    output = []
    for l in external_libs:
        output.append(to_module_name(l))
    return output


_FORMATS = {
    "cjs": struct(
        config = "//bundle:cjs_config",
        extension = ".cjs",
    ),
    "esm": struct(
        config = "//bundle:esm_config",
        extension = ".mjs",
    ),
}

def bundle(
        name,
        format = "cjs",
        external_libs = [],
        output = None,
        minify = True,
        sourcemap = None,
        sources_content = True,
        target = "es2022",
        **kwargs):
    options = _FORMATS[format]

    esbuild(
        name = name,
        platform = "node",
        config = options.config,
        external = to_externals(external_libs),
        minify = minify,
        format = format,
        output = output or name + options.extension,
        sourcemap = sourcemap,
        sources_content = sources_content,
        target = target,
        **kwargs
    )

def cjs_bundle(name, **kwargs):
    bundle(name = name, format = "cjs", **kwargs)

def esm_bundle(name, **kwargs):
    bundle(name = name, format = "esm", **kwargs)