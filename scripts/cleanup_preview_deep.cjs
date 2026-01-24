const { spawnSync } = require('child_process');

const PROJECT_NAME = 'email-automator-candidate-flow';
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
    };
}

function inspectDeployment(url) {
    sleepSync(200);
    const res = runCmd(`vercel inspect ${url} --no-color`);
    const out = stripAnsi(res.output);

    const targetMatch = out.match(/target\s+([a-zA-Z0-9_\-]+)/);
    const target = targetMatch ? targetMatch[1].toLowerCase() : 'unknown';

    const createdMatch = out.match(/created\s+(.+)/);
    let createdTime = 0;
    if (createdMatch) {
        let dateStr = createdMatch[1].trim().replace(/\[.*\]$/, '').trim();
        createdTime = Date.parse(dateStr);
    }

    return { url, target, createdTime };
}

let nextCursor = null;
let checkedCount = 0;
const MAX_CHECK = 2000;
let deletedCount = 0;

console.log(`Starting DEEP PREVIEW cleanup for ${PROJECT_NAME} older than 2026-01-01`);

while (checkedCount < MAX_CHECK) {
    const cmd = `vercel list ${PROJECT_NAME} --environment preview ${nextCursor ? `--next ${nextCursor}` : ''} --no-color`;
    const res = runCmd(cmd);

    if (!res.output.trim()) break;

    const lines = res.output.split('\n').filter(l => l.includes('https://'));
    if (lines.length === 0) break;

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

        const dateObj = new Date(info.createdTime);
        const isOld = info.createdTime < CUTOFF_DATE;
        const isPreview = info.target === 'preview';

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

    // Extract next cursor
    const nextMatch = res.output.match(/--next (\d+)/);
    if (nextMatch) {
        nextCursor = nextMatch[1];
    } else {
        console.log("No next cursor found. End of list.");
        break;
    }
}

console.log(`Finished. Checked: ${checkedCount}, Deleted: ${deletedCount}`);
