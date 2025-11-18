#!/bin/bash

# Batch of 15 URLs from current page
urls=(
"https://email-automator-candidate-flow-8phbhr8xy-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-4x9i71i8f-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-1uzw7z4ue-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-eudha37b8-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-pvgv56t14-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-bwzoibkmr-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-gucp5ec7r-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-4lencs4u0-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-bfqjqbp7l-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-jqaeskkpb-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-9nlabhgwe-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-69idj4t9x-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-9tteu8od0-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-u4pjldnyx-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-ljdvrv818-khoi-dangs-projects.vercel.app"
)

count=0
for url in "${urls[@]}"; do
    echo "Deleting $url..."
    vercel rm "$url" --yes
    count=$((count + 1))
    echo "Deleted $count/15"
done

echo "Batch completed! Deleted $count deployments."
