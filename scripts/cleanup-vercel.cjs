const { spawnSync } = require('child_process');

// Configuration
const PROJECT_NAME = process.env.VERCEL_PROJECT_NAME || 'email-automator-candidate-flow';
const CUTOFF_DATE_STR = process.env.CUTOFF_DATE || '2026-01-01T00:00:00Z';
const CUTOFF_DATE = new Date(CUTOFF_DATE_STR).getTime();
const IS_CI = process.env.CI === 'true';

// Authentication args for Vercel CLI
const TOKEN = process.env.VERCEL_TOKEN;
const ORG_ID = process.env.VERCEL_ORG_ID;
const PROJECT_ID = process.env.VERCEL_PROJECT_ID;

let authArgs = '';
if (TOKEN) authArgs += ` --token ${TOKEN}`;
if (ORG_ID) authArgs += ` --scope ${ORG_ID}`;
// Project ID is implicit if we are in the folder linked, but for safety in CI we might need to link or just rely on scope + project name query.
// vercel list [project-name] usually works with just token + scope.

const sleepSync = (ms) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { }
};

function stripAnsi(str) {
    return str.replace(/\x1B\[[0-9;]*[mK]/g, '');
}

function runCmd(cmdStr) {
    // Append auth args if not already present (script logic might add them manually too)
    const fullCmd = `${cmdStr} ${authArgs}`;
    // console.log(`Running: ${fullCmd.replace(TOKEN, '***')}`); // Debug masking token

    // In CI, spawnSync shell: true might need explicit shell path or just works on Ubuntu.
    const res = spawnSync(cmdStr + authArgs, { encoding: 'utf8', shell: true });
    return {
        success: res.status === 0,
        output: (res.stdout || '') + '\n' + (res.stderr || ''),
        status: res.status
    };
}

function inspectDeployment(url) {
    sleepSync(200); // Rate limit
    const res = runCmd(`vercel inspect ${url} --no-color`);
    const out = stripAnsi(res.output);

    // Parse target
    const targetMatch = out.match(/target\s+([a-zA-Z0-9_\-]+)/);
    const target = targetMatch ? targetMatch[1].toLowerCase() : 'unknown';

    // Parse created
    const createdMatch = out.match(/created\s+(.+)/);
    let createdTime = 0;
    if (createdMatch) {
        let dateStr = createdMatch[1].trim();
        dateStr = dateStr.replace(/\[.*\]$/, '').trim();
        createdTime = Date.parse(dateStr);
    }

    return { url, target, createdTime };
}

let nextCursor = null;
let checkedCount = 0;
const MAX_CHECK = IS_CI ? 5000 : 1000; // Allow deeper check in CI
let deletedCount = 0;

console.log(`Starting cleanup for ${PROJECT_NAME}`);
console.log(`Environment: PREVIEW only`);
console.log(`Cutoff: < ${CUTOFF_DATE_STR}`);

while (checkedCount < MAX_CHECK) {
    // List deployments. Environment filter supported by CLI.
    const cmd = `vercel list ${PROJECT_NAME} --environment preview ${nextCursor ? `--next ${nextCursor}` : ''} --no-color`;

    const res = runCmd(cmd);

    if (!res.output.trim()) {
        console.log("No more deployments listed.");
        break;
    }

    const lines = res.output.split('\n').map(l => l.trim()).filter(l => l && l.includes('http'));
    if (lines.length === 0) {
        console.log("No URLs found in this page.");
        break;
    }

    let lastTimeInBatch = 0;

    for (const url of lines) {
        if (!url.includes('.vercel.app')) continue;

        process.stdout.write(`Checking ${url} ... `);
        const info = inspectDeployment(url);

        if (info.createdTime > 0) {
            lastTimeInBatch = info.createdTime;
        }

        checkedCount++;

        const dateObj = new Date(info.createdTime);
        const isOld = info.createdTime < CUTOFF_DATE;
        const isPreview = info.target === 'preview';

        const dateStr = info.createdTime > 0 ? dateObj.toISOString().split('T')[0] : 'nodate';
        process.stdout.write(`[${info.target}, ${dateStr}] `);

        if (isOld) {
            // Confirm environment is preview (redundant check but safe)
            if (isPreview) {
                process.stdout.write("-> DELETING... ");
                const delRes = runCmd(`vercel remove ${url} --yes`);
                if (delRes.success) {
                    console.log("Deleted.");
                    deletedCount++;
                } else {
                    console.log("Failed to delete.");
                }
            } else {
                console.log("-> Skipped (Not Preview?!)");
            }
        } else {
            console.log("-> Skipped (Not old enough)");
        }
    }

    if (lastTimeInBatch > 0) {
        nextCursor = lastTimeInBatch;
    } else {
        // Fallback to CLI parsing for next cursor if date fails
        const nextMatch = res.output.match(/--next (\d+)/);
        if (nextMatch) {
            nextCursor = nextMatch[1];
        } else {
            console.log("Could not determine next cursor.");
            break;
        }
    }
}

console.log(`Finished. Checked: ${checkedCount}, Deleted: ${deletedCount}`);
