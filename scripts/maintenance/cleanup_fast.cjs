const { spawnSync } = require('child_process');

const PROJECT_NAME = 'email-automator-candidate-flow';
// Cutoff: Deployments OLDER than 2026-01-01
// We start listing from 2026-01-05 just to be sure we cover the boundary
const START_CURSOR_DATE = new Date('2026-01-05T00:00:00Z').getTime();
const CUTOFF_DATE = new Date('2026-01-01T00:00:00Z').getTime();

const sleepSync = (ms) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { }
};

function stripAnsi(str) {
    return str.replace(/\x1B\[[0-9;]*[mK]/g, '');
}

function runCmd(cmdStr) {
    const res = spawnSync(cmdStr, { encoding: 'utf8', shell: true });
    return {
        success: res.status === 0,
        output: (res.stdout || '') + '\n' + (res.stderr || ''),
        status: res.status
    };
}

function inspectDeployment(url) {
    sleepSync(500);
    const res = runCmd(`vercel inspect ${url} --no-color`);
    const out = stripAnsi(res.output);

    const targetMatch = out.match(/target\s+([a-zA-Z0-9_\-]+)/);
    const target = targetMatch ? targetMatch[1].toLowerCase() : 'unknown';

    const createdMatch = out.match(/created\s+(.+)/);
    let createdTime = 0;
    if (createdMatch) {
        let dateStr = createdMatch[1].trim();
        dateStr = dateStr.replace(/\[.*\]$/, '').trim();
        createdTime = Date.parse(dateStr);
    }

    return { url, target, createdTime };
}

let nextCursor = START_CURSOR_DATE;
let checkedCount = 0;
const MAX_CHECK = 1000; // Can check more since we are in the target zone
let deletedCount = 0;

console.log(`Starting cleanup for ${PROJECT_NAME} older than 2026-01-01`);
console.log(`Jumping directly to cursor: ${START_CURSOR_DATE} (${new Date(START_CURSOR_DATE).toISOString()})`);

while (checkedCount < MAX_CHECK) {
    const cmd = `vercel list ${PROJECT_NAME} --next ${nextCursor} --no-color`;
    const res = runCmd(cmd);

    if (!res.output.trim()) {
        console.log("No more deployments listed.");
        break;
    }

    const lines = res.output.split('\n').map(l => l.trim()).filter(l => l && l.includes('http'));
    if (lines.length === 0) {
        console.log("No URLs found.");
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

        if (isPreview && isOld) {
            process.stdout.write("-> DELETING... ");
            sleepSync(200);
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

    if (lastTimeInBatch > 0) {
        nextCursor = lastTimeInBatch;
    } else {
        console.log("Could not determine next cursor.");
        break;
    }
}

console.log(`Finished. Checked: ${checkedCount}, Deleted: ${deletedCount}`);
