#!/usr/bin/env node

import { execSync } from 'child_process';

const KEEP_RECENT_COUNT = 3; // Giữ lại 3 deployments gần nhất

async function bulkDeleteDeployments() {
  console.log('🧹 Bulk Delete Vercel Deployments');
  console.log(`🎯 Keeping ${KEEP_RECENT_COUNT} most recent deployments\n`);

  try {
    // Get all deployments
    console.log('📋 Getting deployment list...');
    const output = execSync('vercel ls', { encoding: 'utf8' });
    const lines = output.split('\n');
    
    // Extract deployment URLs
    const deploymentUrls = [];
    for (const line of lines) {
      const match = line.match(/(https:\/\/email-automator-candidate-flow-[a-z0-9]+-khoi-dangs-projects\.vercel\.app)/);
      if (match) {
        deploymentUrls.push(match[1]);
      }
    }

    console.log(`📊 Found ${deploymentUrls.length} total deployments`);
    
    if (deploymentUrls.length <= KEEP_RECENT_COUNT) {
      console.log('✅ No deployments need to be deleted');
      return;
    }

    // Skip the first N most recent deployments
    const deploymentsToDelete = deploymentUrls.slice(KEEP_RECENT_COUNT);
    
    console.log(`🗑️ Will delete ${deploymentsToDelete.length} deployments:`);
    deploymentsToDelete.forEach((url, index) => {
      console.log(`${index + 1}. ${url}`);
    });

    console.log('\n🚀 Starting deletion process...');
    
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < deploymentsToDelete.length; i++) {
      const url = deploymentsToDelete[i];
      
      try {
        console.log(`🔄 [${i + 1}/${deploymentsToDelete.length}] Deleting: ${url}`);
        execSync(`vercel rm "${url}" --yes`, { stdio: 'pipe' });
        console.log(`✅ Deleted successfully`);
        successCount++;
        
        // Add small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (error) {
        console.log(`❌ Failed to delete: ${error.message.split('\n')[0]}`);
        failCount++;
      }
    }

    console.log('\n🎉 Cleanup Summary:');
    console.log(`✅ Successfully deleted: ${successCount}`);
    console.log(`❌ Failed to delete: ${failCount}`);
    console.log(`🏠 Remaining deployments: ${KEEP_RECENT_COUNT}`);

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

bulkDeleteDeployments();