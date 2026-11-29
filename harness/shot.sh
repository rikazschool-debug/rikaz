#!/bin/bash
(cd /tmp/webout && python3 -m http.server 8765 >/tmp/http.log 2>&1 & echo $! > /tmp/http.pid)
sleep 1; cd /tmp && timeout 60 google-chrome --headless=new --no-sandbox --disable-gpu --window-size=${W:-390},${H:-844} --virtual-time-budget=${T:-12000} --screenshot=$1 "http://localhost:8765/$2" >/dev/null 2>&1
kill $(cat /tmp/http.pid)
