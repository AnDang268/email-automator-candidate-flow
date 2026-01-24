const { spawnSync } = require('child_process');

const PROJECT_NAME = 'email-automator-candidate-flow';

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

let nextCursor = null;
let page = 1;

console.log(`Diagnosing Preview Deployments for ${PROJECT_NAME}...`);

for (let i = 0; i < 50; i++) {
    const cmd = `vercel list ${PROJECT_NAME} --environment preview ${nextCursor ? `--next ${nextCursor}` : ''} --no-color`;
    const res = runCmd(cmd);

    if (!res.output.trim()) break;

    // Filter lines that contain a URL
    const lines = res.output.split('\n').filter(l => l.includes('https://'));
    if (lines.length === 0) {
        console.log(`Page ${page}: No deployments found.`);
        break;
    }

    // Extract URL more carefully. usually it's the second column but let's find the http string.
    const firstLine = lines[0];
    const urlMatch = firstLine.match(/(https:\/\/[^\s]+)/);
    const firstUrl = urlMatch ? urlMatch[1] : null;

    let dateInfo = "Unknown Date";
    if (firstUrl) {
        // console.log(`Inspecting ${firstUrl}...`);
        const ins = runCmd(`vercel inspect ${firstUrl} --no-color`);
        const createdMatch = ins.output.match(/created\s+(.+)/);
        if (createdMatch) {
            dateInfo = createdMatch[1].trim().replace(/\[.*\]$/, '');
        }
    }

    // Extract next cursor
    const nextMatch = res.output.match(/--next (\d+)/);
    nextCursor = nextMatch ? nextMatch[1] : null;

    console.log(`Page ${page}: ${dateInfo} (Next Cursor: ${nextCursor || 'END'})`);

    if (!nextCursor) break;
    page++;
}
