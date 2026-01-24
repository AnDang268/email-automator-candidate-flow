const { spawnSync } = require('child_process');

// Configuration
const PROJECT_NAME = process.env.VERCEL_PROJECT_NAME || 'email-automator-candidate-flow';
const CUTOFF_DATE_STR = process.env.CUTOFF_DATE || '2026-01-01T00:00:00Z';
const CUTOFF_DATE = new Date(CUTOFF_DATE_STR).getTime();
const IS_CI = process.env.CI === 'true';

// Authentication args for Vercel CLI
const TOKEN = process.env.VERCEL_TOKEN;
const ORG_ID = process.env.VERCEL_ORG_ID;

let authArgs = '';
if (TOKEN) authArgs += ` --token ${TOKEN}`;
if (ORG_ID) authArgs += ` --scope ${ORG_ID}`;

const sleepSync = (ms) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { }
};

function stripAnsi(str) {
    return str.replace(/\x1B\[[0-9;]*[mK]/g, '');
}

function runCmd(cmdStr) {
    const res = spawnSync(cmdStr + authArgs, { encoding: 'utf8', shell: true });
    return {
        success: res.status === 0,
        output: (res.stdout || '') + '\n' + (res.stderr || ''),
        status: res.status
    };
}

function inspectDeployment(url) {
    sleepSync(200);
    const res = runCmd(`vercel inspect ${url} --no-color`);
    const out = stripAnsi(res.output);

    // Parse target
    const targetMatch = out.match(/target\s+([a-zA-Z0-9_\-]+)/);
    const target = targetMatch ? targetMatch[1].toLowerCase() : 'unknown';

    // Parse created
    const createdMatch = out.match(/created\s+(.+)/);
    let createdTime = 0;
    if (createdMatch) {
        // remove brackets at end
        let dateStr = createdMatch[1].trim().replace(/\[.*\]$/, '').trim();
        createdTime = Date.parse(dateStr);
    }

    return { url, target, createdTime };
}

let nextCursor = null;
let checkedCount = 0;
const MAX_CHECK = IS_CI ? 5000 : 2000;
let deletedCount = 0;

console.log(`Starting DEEP PREVIEW cleanup for ${PROJECT_NAME}`);
console.log(`Cutoff: < ${CUTOFF_DATE_STR}`);

while (checkedCount < MAX_CHECK) {
    const cmd = `vercel list ${PROJECT_NAME} --environment preview ${nextCursor ? `--next ${nextCursor}` : ''} --no-color`;

    const res = runCmd(cmd);

    if (!res.output.trim()) {
        console.log("No more deployments listed.");
        break;
    }

    const lines = res.output.split('\n').filter(l => l.includes('https://'));
    if (lines.length === 0) {
        console.log("No URLs found in this page.");
        break;
    }

    let lastTimeInBatch = 0;

    for (const line of lines) {
        const urlMatch = line.match(/(https:\/\/[^\s]+)/);
        if (!urlMatch) continue;
        const url = urlMatch[1];
        if (!url.includes('.vercel.app')) continue;

        process.stdout.write(`Checking ${url} ... `);
        const info = inspectDeployment(url);

        if (info.createdTime > 0) {
            lastTimeInBatch = info.createdTime;
        }

        checkedCount++;

        const isOld = info.createdTime < CUTOFF_DATE;
        const isPreview = info.target === 'preview';

        const dateObj = new Date(info.createdTime);
        const dateStr = info.createdTime > 0 ? dateObj.toISOString().split('T')[0] : 'nodate';
        process.stdout.write(`[${info.target}, ${dateStr}] `);

        if (isOld && isPreview) {
            process.stdout.write("-> DELETING... ");
            const delRes = runCmd(`vercel remove ${url} --yes`);
            if (delRes.success) {
                console.log("Deleted.");
                deletedCount++;
            } else {
                console.log("Failed to delete.");
            }
        } else {
            console.log("-> Skipped");
        }
    }

    // Fallback Next Cursor
    const nextMatch = res.output.match(/--next (\d+)/);
    if (nextMatch) {
        nextCursor = nextMatch[1];
    } else {
        console.log("No next cursor. Finished.");
        break;
    }
}

console.log(`Finished. Checked: ${checkedCount}, Deleted: ${deletedCount}`);
