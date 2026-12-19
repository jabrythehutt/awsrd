load("@rules_lint//lint:lint_test.bzl", "lint_test")
load("@rules_lint//lint:shellcheck.bzl", "lint_shellcheck_aspect")

shellcheck = lint_shellcheck_aspect(
    binary = Label("@rules_lint//lint:shellcheck_bin"),
    config = Label("//:.shellcheckrc"),
)

eslint_test = lint_test(aspect = shellcheck)
