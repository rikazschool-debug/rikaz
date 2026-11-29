#!/bin/bash
# usage: rebuild.sh name...   (rebuild harness web export, shoot, compare)
cd /tmp/rk && EXPO_PUBLIC_HARNESS=1 EXPO_PUBLIC_MOBILE_ID_LOGIN=1 timeout 110 npx expo export --platform web --output-dir /tmp/webout 2>&1 | grep -i "error\|Exported"
