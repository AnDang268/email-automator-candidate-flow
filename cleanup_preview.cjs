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
        status: res.status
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
        let dateStr = createdMatch[1].trim();
        dateStr = dateStr.replace(/\[.*\]$/, '').trim();
        createdTime = Date.parse(dateStr);
    }

    return { url, target, createdTime };
}

let nextCursor = null;
let checkedCount = 0;
const MAX_CHECK = 1000;
let deletedCount = 0;

console.log(`Starting PREVIEW ONLY cleanup for ${PROJECT_NAME} older than 2026-01-01`);

while (checkedCount < MAX_CHECK) {
    // Add environment filter to the list command
    const cmd = `vercel list ${PROJECT_NAME} --environment preview ${nextCursor ? `--next ${nextCursor}` : ''} --no-color`;

    //console.log("Running list command...");
    const res = runCmd(cmd);

    if (!res.output.trim()) {
        console.log("No more deployments listed.");
        break;
    }

    const lines = res.output.split('\n').map(l => l.trim()).filter(l => l && l.includes('http'));
    if (lines.length === 0) {
        // Only stop if we truly found nothing and it wasn't just a page of meta text
        // Vercel list usually lists items.
        // If we heavily filter, we might get empty pages? No, API usually returns matches.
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
        // Double check target just in case, though list --environment preview should handle it.
        const isPreview = info.target === 'preview';

        const dateStr = info.createdTime > 0 ? dateObj.toISOString().split('T')[0] : 'nodate';
        process.stdout.write(`[${info.target}, ${dateStr}] `);

        if (isOld) {
            process.stdout.write("-> DELETING... ");
            const delRes = runCmd(`vercel remove ${url} --yes`);
            if (delRes.success) {
                console.log("Deleted.");
                deletedCount++;
            } else {
                console.log("Failed to delete.");
            }
        } else {
            console.log("-> Skipped (Not old enough)");
        }
    }

    if (lastTimeInBatch > 0) {
        nextCursor = lastTimeInBatch;
    } else {
        // If we can't find a cursor from the dates, we might accept the one vercel gives?
        // CLI output: "> To display the next page, run `vercel ls ... --next X`"
        // Let's try to scrape that if we failed to get dates.
        const nextMatch = res.output.match(/--next (\d+)/);
        if (nextMatch) {
            nextCursor = nextMatch[1];
            console.log(`Using CLI provided cursor: ${nextCursor}`);
        } else {
            console.log("Could not determine next cursor.");
            break;
        }
    }
}

console.log(`Finished. Checked: ${checkedCount}, Deleted: ${deletedCount}`);
