#!/usr/bin/env node

/**
 * Vercel Deployment & Branch Cleanup Script
 * Xóa các deployments và branches cũ trước ngày 31/7/2025
 */

import { execSync, exec } from 'child_process';
import readline from 'readline';

// Configuration - Keep only last 5 deployments
const KEEP_RECENT_COUNT = 5; // Giữ lại 5 deployments gần nhất
const CUTOFF_DATE = new Date(Date.now() - 24 * 60 * 60 * 1000); // 1 ngày trước
const TEAM_ID = process.env.VERCEL_TEAM_ID; // Optional: team ID nếu là team project
const VERCEL_TOKEN = process.env.VERCEL_TOKEN; // Vercel token from environment

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

/**
 * Promisify exec function
 */
function execAsync(command) {
  return new Promise((resolve, reject) => {
    exec(command, (error, stdout, stderr) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(stdout);
    });
  });
}

/**
 * Ask for confirmation
 */
function askConfirmation(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.toLowerCase().startsWith('y'));
    });
  });
}

/**
 * Get all Vercel deployments using text parsing
 */
async function getVercelDeployments() {
  console.log('🔍 Getting Vercel deployments...');
  
  try {
    let command = 'vercel ls';
    if (TEAM_ID) {
      command += ` --scope ${TEAM_ID}`;
    }
    
    const output = await execAsync(command);
    const lines = output.split('\n');
    const deployments = [];
    
    // Parse deployment URLs from output
    for (const line of lines) {
      if (line.includes('https://email-automator-candidate-flow-') && line.includes('vercel.app')) {
        const urlMatch = line.match(/https:\/\/email-automator-candidate-flow-[a-z0-9]+-khoi-dangs-projects\.vercel\.app/);
        if (urlMatch) {
          // Extract deployment ID from URL
          const url = urlMatch[0];
          const idMatch = url.match(/email-automator-candidate-flow-([a-z0-9]+)-/);
          const deploymentId = idMatch ? idMatch[1] : url;
          
          deployments.push({
            url: url,
            uid: deploymentId,
            created: new Date() // We'll treat all as recent for bulk cleanup
          });
        }
      }
    }
    
    // Keep only recent deployments and mark older ones for deletion
    if (deployments.length > KEEP_RECENT_COUNT) {
      const toDelete = deployments.slice(KEEP_RECENT_COUNT);
      console.log(`📊 Found ${deployments.length} deployments, keeping ${KEEP_RECENT_COUNT} recent ones`);
      return toDelete;
    }
    
    return [];
  } catch (error) {
    console.error('❌ Error getting deployments:', error.message);
    return [];
  }
}

/**
 * Delete a Vercel deployment
 */
async function deleteDeployment(deploymentId, url) {
  try {
    let command = `vercel rm ${deploymentId} --yes`;
    if (TEAM_ID) {
      command += ` --scope ${TEAM_ID}`;
    }
    
    await execAsync(command);
    console.log(`✅ Deleted deployment: ${url}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to delete ${url}:`, error.message);
    return false;
  }
}

/**
 * Get all Git branches
 */
async function getGitBranches() {
  console.log('🔍 Getting Git branches...');
  
  try {
    const output = await execAsync('git branch -r --merged');
    const branches = output
      .split('\n')
      .map(line => line.trim())
      .filter(line => line && !line.includes('HEAD') && !line.includes('main') && !line.includes('master'))
      .map(line => line.replace('origin/', ''));
    
    return branches;
  } catch (error) {
    console.error('❌ Error getting branches:', error.message);
    return [];
  }
}

/**
 * Get branch last commit date
 */
async function getBranchLastCommitDate(branch) {
  try {
    const output = await execAsync(`git log -1 --format="%ci" origin/${branch}`);
    return new Date(output.trim());
  } catch (error) {
    console.error(`❌ Error getting commit date for ${branch}:`, error.message);
    return new Date(); // Return current date if error
  }
}

/**
 * Delete a Git branch (local and remote)
 */
async function deleteBranch(branch) {
  try {
    // Delete local branch if exists
    try {
      await execAsync(`git branch -D ${branch}`);
      console.log(`🗑️  Deleted local branch: ${branch}`);
    } catch (localError) {
      // Branch might not exist locally, continue
    }
    
    // Delete remote branch
    await execAsync(`git push origin --delete ${branch}`);
    console.log(`✅ Deleted remote branch: ${branch}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to delete branch ${branch}:`, error.message);
    return false;
  }
}

/**
 * Main cleanup function
 */
async function cleanup() {
  console.log(`🧹 Vercel Deployment Bulk Cleanup Script`);
  console.log(`🎯 Strategy: Keep ${KEEP_RECENT_COUNT} most recent deployments, delete the rest`);
  console.log('='.repeat(60));

  // Check if we're in a git repository
  try {
    execSync('git rev-parse --git-dir', { stdio: 'ignore' });
  } catch (error) {
    console.error('❌ Not in a Git repository!');
    process.exit(1);
  }

  // Check if Vercel CLI is installed and logged in
  try {
    execSync('vercel --version', { stdio: 'ignore' });
  } catch (error) {
    console.error('❌ Vercel CLI not installed! Install with: npm i -g vercel');
    process.exit(1);
  }

  try {
    execSync('vercel whoami', { stdio: 'ignore' });
  } catch (error) {
    console.error('❌ Not logged in to Vercel! Run: vercel login');
    process.exit(1);
  }

  // 1. Clean up Vercel deployments
  console.log('\n📦 STEP 1: Cleaning up Vercel deployments...');
  const oldDeployments = await getVercelDeployments();
  
  if (oldDeployments.length === 0) {
    console.log('✅ No old deployments to clean up');
  } else {
    console.log(`Found ${oldDeployments.length} deployments to delete:`);
    oldDeployments.forEach(dep => {
      console.log(`  - ${dep.url} (created: ${new Date(dep.created).toLocaleDateString('vi-VN')})`);
    });

    const confirmDeployments = await askConfirmation(`\n❓ Delete ${oldDeployments.length} deployments? (y/N): `);
    
    if (confirmDeployments) {
      let deletedCount = 0;
      for (const deployment of oldDeployments) {
        const success = await deleteDeployment(deployment.uid, deployment.url);
        if (success) deletedCount++;
        
        // Add delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      console.log(`\n✅ Successfully deleted ${deletedCount}/${oldDeployments.length} deployments`);
    } else {
      console.log('⏭️  Skipped deployment cleanup');
    }
  }

  // 2. Clean up Git branches
  console.log('\n🌿 STEP 2: Cleaning up Git branches...');
  const branches = await getGitBranches();
  
  if (branches.length === 0) {
    console.log('✅ No merged branches to clean up');
  } else {
    console.log('📋 Checking branch dates...');
    const oldBranches = [];
    
    for (const branch of branches) {
      const lastCommitDate = await getBranchLastCommitDate(branch);
      if (lastCommitDate < CUTOFF_DATE) {
        oldBranches.push({ name: branch, lastCommit: lastCommitDate });
      }
    }
    
    if (oldBranches.length === 0) {
      console.log('✅ No old branches to clean up');
    } else {
      console.log(`Found ${oldBranches.length} old branches to delete:`);
      oldBranches.forEach(branch => {
        console.log(`  - ${branch.name} (last commit: ${branch.lastCommit.toLocaleDateString('vi-VN')})`);
      });

      const confirmBranches = await askConfirmation(`\n❓ Delete ${oldBranches.length} branches? (y/N): `);
      
      if (confirmBranches) {
        let deletedCount = 0;
        for (const branch of oldBranches) {
          const success = await deleteBranch(branch.name);
          if (success) deletedCount++;
        }
        console.log(`\n✅ Successfully deleted ${deletedCount}/${oldBranches.length} branches`);
      } else {
        console.log('⏭️  Skipped branch cleanup');
      }
    }
  }

  console.log('\n🎉 Cleanup completed!');
  rl.close();
}

/**
 * Handle script errors
 */
process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled error:', error);
  rl.close();
  process.exit(1);
});

process.on('SIGINT', () => {
  console.log('\n👋 Cleanup cancelled by user');
  rl.close();
  process.exit(0);
});

// Run the script
cleanup();