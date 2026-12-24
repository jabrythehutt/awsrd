load("@rules_lint//lint:lint_test.bzl", "lint_test")
load("@rules_lint//lint:oxlint.bzl", "lint_oxlint_aspect")

oxlint = lint_oxlint_aspect(
    # JS plugins reserve a large arena per worker; small Linux CI hosts can fail
    # that allocation. Limit this example until the upstream allocator is fixed:
    # https://github.com/oxc-project/oxc/issues/20331
    args = ["--threads=1"],
    binary = Label("//tools/lint:oxlint"),
    config = Label("//:oxlint_config"),
    fix_binary = Label("//tools/lint:oxlint_for_fix"),
)

oxlint_test = lint_test(aspect = oxlint)
