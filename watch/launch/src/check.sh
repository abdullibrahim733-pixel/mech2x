#!/usr/bin/env bash
# Decode both movies and check the URL in the picture, including at half resolution.
set -euo pipefail
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
url=https://abdullibrahim733-pixel.github.io/mech2x/
for item in Orbit-One Orbit-One-vertical; do
    video="watch/launch/$item.mp4"
    if [[ $item = Orbit-One ]]; then
        expected=1920,1080,24/1,1152
        tests=(43.6 45.4 47.8)
    else
        expected=1080,1920,24/1,492
        tests=(14.5 17.5 20.3)
    fi
    data=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames -of csv=p=0 "$video")
    [[ "$data" == "$expected" ]]
    ffmpeg -v error -xerror -i "$video" -map 0:v -map 0:a -f null -
    ffmpeg -v error -y -i "$video" -map 0:s:0 "$work/captions.srt"
    diff -B "watch/launch/$item.en.srt" "$work/captions.srt"
    for seek in "${tests[@]}"; do
        for scale in 1 2; do
            ffmpeg -v error -y -ss "$seek" -i "$video" -frames:v 1 -vf "scale=iw/$scale:ih/$scale" "$work/check.png"
            decoded=$(zbarimg --quiet --raw "$work/check.png" 2>/dev/null)
            [[ "$decoded" = "$url" ]]
        done
    done
    echo "$item passed video, caption and QR checks"
done
