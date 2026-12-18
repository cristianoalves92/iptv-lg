#!/bin/sh
export PATH=/usr/bin:/bin
while true; do
  if sleep 2 | luna-send -w 5000 -n 1 luna://com.webos.service.apiadapter/tv/getChannelList '{}' | node stations.js &&
     node publish.js stations; then
    nice -n 12 node update.js && node publish.js guide
    sleep 10800
  else
    sleep 60
  fi
done
