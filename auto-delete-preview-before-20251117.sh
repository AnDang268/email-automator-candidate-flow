#!/bin/bash

# Danh sách các preview deployment trước 17/11/2025
urls=(
"https://email-automator-candidate-flow-23o1k5u0f-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-gam1yr77p-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-adtq8rw94-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-2gc3wcdzy-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-ivs4ewb5y-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-9lzz4oowe-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-5wp6y9u90-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-hbahuii9y-khoi-dangs-projects.vercel.app"
)

count=0
for url in "${urls[@]}"; do
    echo "Deleting $url..."
    vercel rm "$url" --yes
    count=$((count + 1))
    echo "Deleted $count/${#urls[@]}"
done

echo "Batch completed! Deleted $count deployments."
