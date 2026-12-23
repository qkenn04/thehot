#!/usr/bin/env bash
set -euo pipefail

git archive HEAD -- ':!public/videos' \
  | docker run --rm -i --network none python:3.13-alpine \
    sh -c 'mkdir /repo && tar -x -C /repo && python3 /repo/scripts/check-links.py /repo'
