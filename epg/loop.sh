#!/bin/sh
export PATH=/usr/bin:/bin
sleep 45
while true; do
  nice -n 12 /usr/bin/node ./update.js
  /usr/bin/node ./publish.js
  sleep 10800
done
