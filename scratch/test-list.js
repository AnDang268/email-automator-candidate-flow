// Using native fetch in Node.js >= 18

const TOKEN = "vcp_46aKsXC0yuqcaUC53vW2ulqqgdu396Z1fysOr7fF5UlaWKBaT340pJoC";
const PROJECT_ID = "prj_zYBDjhUz0ueZFMhuh800epgHqFPc";
const TEAM_ID = "team_HhFyGQppBIi725WmGWNnfYh3";

async function main() {
  const url = `https://api.vercel.com/v6/deployments?projectId=${PROJECT_ID}&teamId=${TEAM_ID}&limit=10`;
  console.log(`Fetching from: ${url}`);
  try {
    const res = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${TOKEN}`
      }
    });
    
    if (!res.ok) {
      const text = await res.text();
      console.error(`HTTP Error: ${res.status} ${res.statusText}`, text);
      return;
    }
    
    const data = await res.json();
    console.log("Success! Received response.");
    console.log("Pagination:", JSON.stringify(data.pagination, null, 2));
    if (data.deployments && data.deployments.length > 0) {
      console.log(`Found ${data.deployments.length} deployments.`);
    } else {
      console.log("No deployments found.");
    }
  } catch (err) {
    console.error("Fetch error:", err);
  }
}

main();
