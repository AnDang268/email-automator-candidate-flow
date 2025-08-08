#!/usr/bin/env node

import { execSync } from 'child_process';

async function simpleDeleteOld() {
  console.log('🧹 Simple Delete Old Deployments');
  console.log('🎯 Deleting deployments that are 4+ days old');
  console.log('='.repeat(50));

  // Get the raw output first
  console.log('📋 Getting all deployments...');
  const output = execSync('vercel ls', { encoding: 'utf8' });
  
  console.log('📝 Raw output preview:');
  console.log(output.substring(0, 500) + '...\n');

  // Extract URLs and ages more simply
  const lines = output.split('\n');
  const deploymentsToDelete = [];

  console.log('🔍 Analyzing each line:');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Simple check: if line contains "d" followed by space, and contains our URL
    if (line.includes('email-automator-candidate-flow-') && 
        line.includes('vercel.app') && 
        /\d+d\s+/.test(line)) {
      
      const urlMatch = line.match(/(https:\/\/email-automator-candidate-flow-[a-z0-9]+-khoi-dangs-projects\.vercel\.app)/);
      const ageMatch = line.match(/(\d+)d/);
      
      if (urlMatch && ageMatch) {
        const days = parseInt(ageMatch[1]);
        if (days >= 4) { // Delete deployments 4+ days old
          deploymentsToDelete.push({
            url: urlMatch[1],
            days: days
          });
          console.log(`✅ Will delete: ${days} days old - ${urlMatch[1]}`);
        } else {
          console.log(`⏭️  Keep: ${days} days old - ${urlMatch[1]}`);
        }
      }
    }
  }

  if (deploymentsToDelete.length === 0) {
    console.log('\n✅ No deployments 4+ days old found to delete');
    return;
  }

  console.log(`\n🗑️ Found ${deploymentsToDelete.length} deployments to delete`);
  console.log('🚀 Starting deletion...\n');

  let successCount = 0;
  for (let i = 0; i < deploymentsToDelete.length; i++) {
    const dep = deploymentsToDelete[i];
    
    try {
      console.log(`🔄 [${i + 1}/${deploymentsToDelete.length}] Deleting ${dep.days}d old deployment...`);
      execSync(`vercel rm "${dep.url}" --yes`, { stdio: 'pipe' });
      console.log(`✅ Deleted successfully`);
      successCount++;
      
      // Small delay
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      console.log(`❌ Failed: ${error.message.split('\n')[0]}`);
    }
  }

  console.log(`\n🎉 Completed! Successfully deleted ${successCount}/${deploymentsToDelete.length} deployments`);
}

simpleDeleteOld();