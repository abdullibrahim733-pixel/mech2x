#!/usr/bin/env bash
# Run from the root of the repository or the unpacked edit kit.
set -euo pipefail
folder=watch/launch
frames=.tools/launch/frames
title=Orbit-One
length=48
count=1152
poster=0336
if [[ "${FILM_FORMAT:-}" == "vertical" ]]; then
    title=Orbit-One-vertical
    length=20.5
    count=492
    poster=0071
    frames=.tools/launch/vertical/frames
fi

for ((f=0;f<count;f++)); do
    printf -v path "%s/%04d.jpg" "$frames" "$f"
    if [[ ! -s "$path" ]]; then
        echo "Missing frame $path" >&2
        exit 1
    fi
done

ffmpeg -nostdin -hide_banner -loglevel error -y \
    -framerate 24 -start_number 0 -i "$frames/%04d.jpg" \
    -i "$folder/assets/${title}-mix.wav" -i "$folder/$title.en.srt" \
    -map 0:v -map 1:a -map 2:s \
    -vf 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p' \
    -c:v libx264 -preset fast -threads 5 -crf 16 -pix_fmt yuv420p \
    -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
    -c:a aac -b:a 224k -ar 48000 -c:s mov_text \
    -metadata:s:a:0 language=eng -metadata:s:s:0 language=eng \
    -metadata:s:s:0 handler_name='English' -disposition:s:0 0 \
    -t "$length" -metadata title='Orbit One | What will you build next?' -metadata artist=MECH2X \
    -movflags +faststart "$folder/$title.mp4"
ffmpeg -nostdin -v error -y -i "$folder/$title.en.srt" "$folder/$title.en.vtt"
cp "$frames/${poster}.jpg" "$folder/${title}-poster.jpg"
