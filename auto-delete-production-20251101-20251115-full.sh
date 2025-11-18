#!/bin/bash
urls=(
"https://email-automator-candidate-flow-9pvqop11p-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-11h99b3eo-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-5oi29rs9m-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-hurg81ejb-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-77u873jxa-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-4hk22wqrd-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-955pec4xl-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-aesuf5nn8-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-mxvaw5zyo-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-6ciif7r99-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-valju3lo3-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-d6v9sv73s-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-cbe0ml3pl-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-4dxwz9ujo-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-814igwuf1-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-7m2tnpzyz-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-5dpvlk28j-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-3j4gnld8b-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-3l8ph2qkh-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-ofq9a0fk6-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-27icpqukq-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-qwvca5c76-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-cxat5b9nh-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-5c6162ti0-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-eta9hfphl-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-ejk5w6e8a-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-inwqxvm7c-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-r80agysmi-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-bhlaiwdi1-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-6h76qf0o2-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-bzso996p8-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-1i629ypcy-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-btyxg0j72-khoi-dangs-projects.vercel.app"
"https://email-automator-candidate-flow-67ur4hhdc-khoi-dangs-projects.vercel.app"
)

count=0
for url in "${urls[@]}"; do
  echo "Deleting $url..."
  vercel rm "$url" --yes
  ((count++))
  echo "Deleted $count/${#urls[@]}"
done
echo "Batch completed! Deleted $count deployments."