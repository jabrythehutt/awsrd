#!/usr/bin/env bash

set -e

for os in linux macos; do
	for arch in arm64 x86_64; do
		bazel run --stamp --config=release \
			--release_platform=${os}_${arch} \
			extension:publish
	done
done
