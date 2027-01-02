#!/bin/bash
# Startet die übersetzte App in einem iPhone- und einem iPad-Simulator (nur auf einem Mac).
# Geprüft wird, ob die eingebauten Kader in der Datenbank der App ankommen und was auf dem Bildschirm steht.
set -u
app=$(find bau/Build/Products -name '*.app' -maxdepth 2 | head -1); kennung=app.karrieremodus.fussball; fehler=0
mkdir -p bilder
cat > bau/lies.swift <<'S'
import Foundation
import Vision
let r = VNRecognizeTextRequest(); r.recognitionLanguages = ["de-DE", "en-US"]
try VNImageRequestHandler(url: URL(fileURLWithPath: CommandLine.arguments[1])).perform([r])
for z in r.results ?? [] { print(z.topCandidates(1).first?.string ?? "") }
S
for art in iPhone iPad; do
  id=$(xcrun simctl list devices available | grep -E "^ +$art" | head -1 | grep -oE '[0-9A-F-]{36}')
  xcrun simctl boot "$id"; xcrun simctl bootstatus "$id" -b > /dev/null
  xcrun simctl install "$id" "$app" && xcrun simctl launch "$id" "$kennung" || fehler=1
  ort=$(xcrun simctl get_app_container "$id" "$kennung" data); gross=0
  # Die kostenlosen Macs sind langsam, deshalb bis zu sechs Minuten warten.
  for i in $(seq 36); do
    gross=$(find "$ort" -ipath '*indexeddb*' -type f -exec stat -f %z {} + | awk '{s+=$1} END {print s+0}')
    test "$gross" -gt 300000 && break; sleep 10
  done
  sleep 10; xcrun simctl io "$id" screenshot "bilder/$art.png"
  echo "$art: $gross Byte in der Datenbank nach etwa $((i * 10)) Sekunden. Text auf dem Bildschirm:"
  swift bau/lies.swift "bilder/$art.png" | tee "bilder/$art.txt"
  if ! { test "$gross" -gt 300000 && grep -qi trainer "bilder/$art.txt"; }; then
    fehler=1; echo "::error::$art: Startseite oder Kader fehlen"
    find "$ort" -type f | head -60
    xcrun simctl spawn "$id" log show --last 8m --style compact --predicate 'process == "App" OR process BEGINSWITH "com.apple.WebKit"' | grep -iE 'error|fail|crash|terminat|exception' | head -60
  fi
  xcrun simctl shutdown "$id"
done
exit $fehler
