#!/bin/bash

# Danh sách các preview deployment từ 1/11/2025 đến 17/11/2025
urls=(
"https://email-automator-candidate-flow-6arenh4s8-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-t44rl5av9-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-h63560zoo-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-mqgw8yogl-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-a2um0loaa-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-3bsq61taz-khoi-dangs-projects.vercel.app"
)

count=0
for url in "${urls[@]}"; do
    echo "Deleting $url..."
    vercel rm "$url" --yes
    count=$((count + 1))
    echo "Deleted $count/${#urls[@]}"
done

echo "Batch completed! Deleted $count deployments."
