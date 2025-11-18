#!/bin/bash

# Batch xóa production deployment từ 1/10/2025 đến 31/10/2025
urls=(
"https://email-automator-candidate-flow-9w1e2w7z7-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-8tt2lv24y-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-6svmgcvuh-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-8eisiebhk-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-22c9x0coe-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-k2yw77ddq-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-iz4af0pr5-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-n5dhrah93-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-a5riigbne-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-5sfxikxv1-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-h52ojqbao-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-c6eq4lbnz-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-8nj007wop-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-ixmx38w47-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-bi8i1gatw-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-cck0vvwu7-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-p3o63rdro-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-llu6zx5f5-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-7xqhbf7hg-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-n6j1htsbq-khoi-dangs-projects.vercel.app"
)

count=0
for url in "${urls[@]}"; do
    echo "Deleting $url..."
    vercel rm "$url" --yes
    count=$((count + 1))
    echo "Deleted $count/${#urls[@]}"
done

echo "Batch completed! Deleted $count deployments."
