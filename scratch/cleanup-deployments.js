// cleanup-deployments.js
// Usage: node scratch/cleanup-deployments.js [--execute]

const TOKEN = "vcp_46aKsXC0yuqcaUC53vW2ulqqgdu396Z1fysOr7fF5UlaWKBaT340pJoC";
const PROJECT_ID = "prj_zYBDjhUz0ueZFMhuh800epgHqFPc";
const TEAM_ID = "team_HhFyGQppBIi725WmGWNnfYh3";

// Cut-off date: 15/07/2026 in Vietnam GMT+7
const CUTOFF_DATE = new Date("2026-07-15T00:00:00+07:00");
const CUTOFF_MS = CUTOFF_DATE.getTime();

const args = process.argv.slice(2);
const isDryRun = !args.includes("--execute");

async function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchAllDeployments() {
  let allDeployments = [];
  let until = null;
  let hasMore = true;
  let page = 1;

  console.log("Starting to fetch deployments...");

  while (hasMore) {
    let url = `https://api.vercel.com/v6/deployments?projectId=${PROJECT_ID}&teamId=${TEAM_ID}&limit=100`;
    if (until) {
      url += `&until=${until}`;
    }

    console.log(`Fetching page ${page}...`);
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${TOKEN}`,
      },
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(
        `HTTP Error listing deployments: ${res.status} ${res.statusText}\n${text}`,
      );
    }

    const data = await res.json();
    const deployments = data.deployments || [];
    allDeployments = allDeployments.concat(deployments);

    console.log(`Page ${page}: fetched ${deployments.length} deployments.`);

    if (data.pagination && data.pagination.next && deployments.length > 0) {
      until = data.pagination.next;
      page++;
      // Polite rate-limiting
      await delay(200);
    } else {
      hasMore = false;
    }
  }

  console.log(`Total deployments fetched: ${allDeployments.length}`);
  return allDeployments;
}

async function deleteDeployment(id) {
  const url = `https://api.vercel.com/v13/deployments/${id}?teamId=${TEAM_ID}`;

  while (true) {
    const res = await fetch(url, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${TOKEN}`,
      },
    });

    if (res.status === 429) {
      let waitMs = 60000; // Default 1 minute
      try {
        const data = await res.json();
        if (data.error && data.error.limit && data.error.limit.reset) {
          const resetTime = data.error.limit.reset;
          waitMs = resetTime - Date.now() + 5000; // 5 seconds buffer
          console.warn(
            `[RATE LIMIT] Hit rate limit on Vercel API. Reset at ${new Date(resetTime).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}.`,
          );
        } else {
          console.warn(
            `[RATE LIMIT] Hit rate limit on Vercel API. No reset time returned, waiting 60s.`,
          );
        }
      } catch (err) {
        console.warn(
          `[RATE LIMIT] Hit rate limit on Vercel API. Failed to parse reset time, waiting 60s.`,
        );
      }

      if (waitMs <= 0) {
        waitMs = 5000; // Minimum 5s wait if already passed
      }

      console.log(
        `Waiting for ${(waitMs / 1000).toFixed(1)} seconds (${(waitMs / 1000 / 60).toFixed(2)} minutes)...`,
      );
      await delay(waitMs);
      console.log(`Resuming deletion...`);
      continue; // retry
    }

    if (!res.ok) {
      const text = await res.text();
      console.error(
        `Failed to delete deployment ${id}: ${res.status} ${res.statusText}`,
        text,
      );
      return false;
    }

    return true;
  }
}

async function main() {
  console.log("=========================================");
  console.log("VERCEL DEPLOYMENT CLEANUP TOOL");
  console.log("=========================================");
  console.log(
    `Cut-off Date (Local GMT+7): ${CUTOFF_DATE.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}`,
  );
  console.log(`Cut-off Date (UTC):         ${CUTOFF_DATE.toUTCString()}`);
  console.log(
    `Mode:                       ${isDryRun ? "DRY RUN (Simulated)" : "LIVE EXECUTION (Deleting files)"}`,
  );
  console.log("=========================================");

  try {
    const deployments = await fetchAllDeployments();

    // Filter deployments created before 15/07/2026
    const toDelete = deployments.filter((d) => d.created < CUTOFF_MS);
    const toKeep = deployments.filter((d) => d.created >= CUTOFF_MS);

    console.log("\n=========================================");
    console.log(`Summary:`);
    console.log(`- Total: ${deployments.length}`);
    console.log(`- Deployments >= 15/07/2026 (Keep): ${toKeep.length}`);
    console.log(
      `- Deployments < 15/07/2026 (Target for deletion): ${toDelete.length}`,
    );
    console.log("=========================================\n");

    if (toKeep.length > 0) {
      console.log("Deployments being KEPT (First 5 shown):");
      toKeep.slice(0, 5).forEach((d) => {
        const dateStr = new Date(d.created).toLocaleString("vi-VN", {
          timeZone: "Asia/Ho_Chi_Minh",
        });
        console.log(
          `  [KEEP] ID: ${d.uid} | Date: ${dateStr} | Target: ${d.target || "preview"} | URL: ${d.url}`,
        );
      });
      if (toKeep.length > 5)
        console.log(`  ... and ${toKeep.length - 5} more.`);
    }

    if (toDelete.length === 0) {
      console.log("No deployments found matching the deletion criteria.");
      return;
    }

    console.log("\nDeployments to be DELETED:");
    toDelete.forEach((d, i) => {
      const dateStr = new Date(d.created).toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
      });
      console.log(
        `  [DELETE #${i + 1}] ID: ${d.uid} | Date: ${dateStr} | Target: ${d.target || "preview"} | URL: ${d.url}`,
      );
    });

    if (isDryRun) {
      console.log(
        "\n[DRY RUN] No deployments were deleted. To proceed with the actual deletion, run:",
      );
      console.log("node scratch/cleanup-deployments.js --execute");
    } else {
      console.log(`\nStarting deletion of ${toDelete.length} deployments...`);
      let successCount = 0;
      let failCount = 0;

      for (let i = 0; i < toDelete.length; i++) {
        const d = toDelete[i];
        console.log(
          `[${i + 1}/${toDelete.length}] Deleting ${d.uid} (${d.url})...`,
        );
        const success = await deleteDeployment(d.uid);
        if (success) {
          successCount++;
          console.log(`  -> Deleted successfully.`);
        } else {
          failCount++;
        }
        // Small rate limit delay between deletes
        await delay(300);
      }

      console.log("\n=========================================");
      console.log("DELETION COMPLETED");
      console.log(`Successfully deleted: ${successCount}`);
      console.log(`Failed to delete:     ${failCount}`);
      console.log("=========================================");
    }
  } catch (error) {
    console.error("An error occurred during execution:", error);
  }
}

main();
