_BASE_URL = "https://s3.amazonaws.com/session-manager-downloads/plugin"

_PACKAGES = {
    "linux_amd64": "ubuntu_64bit/session-manager-plugin.deb",
    "linux_arm64": "ubuntu_arm64/session-manager-plugin.deb",
    "darwin_amd64": "mac/sessionmanager-bundle.zip",
    "darwin_arm64": "mac_arm64/sessionmanager-bundle.zip",
}

def _find_file(ctx, directory, prefix):
    matches = [
        p
        for p in ctx.path(directory).readdir()
        if p.basename.startswith(prefix)
    ]

    if len(matches) != 1:
        fail("Expected one %s* in %s, found %s" % (
            prefix,
            directory,
            matches,
        ))

    return matches[0]

def _session_manager_plugin_impl(ctx):
    platform = ctx.attr.platform
    package = _PACKAGES[platform]

    ctx.download_and_extract(
        url = "%s/%s/%s" % (
            _BASE_URL,
            ctx.attr.version,
            package,
        ),
        sha256 = ctx.attr.sha256,
        output = "package",
        type = "deb" if platform.startswith("linux") else "zip",
    )

    if platform.startswith("linux"):
        payload = _find_file(ctx, "package", "data.tar.")

        ctx.extract(
            archive = payload,
            output = "payload",
        )

        binary = "payload/usr/local/sessionmanagerplugin/bin/session-manager-plugin"

    else:
        binary = "package/sessionmanager-bundle/bin/session-manager-plugin"

    if not ctx.path(binary).exists:
        fail("Session Manager plugin not found at %s" % binary)

    ctx.symlink(
        ctx.path(binary),
        "session-manager-plugin",
    )

    ctx.file("executable.bzl", """
def _native_binary_impl(ctx):
    executable = ctx.actions.declare_file(ctx.label.name)

    ctx.actions.symlink(
        output = executable,
        target_file = ctx.file.src,
        is_executable = True,
    )

    return [DefaultInfo(
        executable = executable,
    )]

native_binary = rule(
    implementation = _native_binary_impl,
    executable = True,
    attrs = {
        "src": attr.label(
            mandatory = True,
            allow_single_file = True,
        ),
    },
)
    """)

    ctx.file("BUILD.bazel", """
load(":executable.bzl", "native_binary")

package(default_visibility = ["//visibility:public"])

exports_files(["session-manager-plugin"])

native_binary(
    name = "plugin",
    src = "session-manager-plugin",
)
    """)

session_manager_plugin_repository = repository_rule(
    implementation = _session_manager_plugin_impl,
    attrs = {
        "version": attr.string(mandatory = True),
        "sha256": attr.string(mandatory = True),
        "platform": attr.string(
            mandatory = True,
            values = _PACKAGES.keys(),
        ),
    },
)