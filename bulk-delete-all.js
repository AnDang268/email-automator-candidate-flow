#!/usr/bin/env node

import { execSync } from 'child_process';

const KEEP_RECENT_COUNT = 3; // Giữ lại 3 deployments gần nhất

async function getAllDeployments() {
  const allDeployments = [];
  let nextToken = null;
  let pageCount = 0;

  while (pageCount < 20) { // Giới hạn 20 trang để tránh vòng lặp vô hạn
    try {
      let command = 'vercel ls';
      if (nextToken) {
        command += ` --next ${nextToken}`;
      }

      console.log(`📋 Getting page ${pageCount + 1}...`);
      const output = execSync(command, { encoding: 'utf8' });
      const lines = output.split('\n');
      
      let foundDeployments = false;
      
      // Extract deployment URLs from this page
      for (const line of lines) {
        const match = line.match(/(https:\/\/email-automator-candidate-flow-[a-z0-9]+-khoi-dangs-projects\.vercel\.app)/);
        if (match) {
          allDeployments.push(match[1]);
          foundDeployments = true;
        }
      }

      // Look for next token
      const nextMatch = output.match(/> To display the next page, run `vercel ls --next (\d+)`/);
      if (nextMatch && foundDeployments) {
        nextToken = nextMatch[1];
        pageCount++;
      } else {
        break;
      }

      // Small delay between requests
      await new Promise(resolve => setTimeout(resolve, 200));

    } catch (error) {
      console.log('No more pages or error:', error.message.split('\n')[0]);
      break;
    }
  }

  console.log(`📊 Total deployments found across ${pageCount + 1} pages: ${allDeployments.length}`);
  return allDeployments;
}

async function bulkDeleteAll() {
  console.log('🧹 Complete Vercel Deployment Cleanup');
  console.log(`🎯 Strategy: Keep ${KEEP_RECENT_COUNT} most recent, delete all others\n`);

  try {
    // Get ALL deployments from all pages
    const allDeployments = await getAllDeployments();
    
    if (allDeployments.length <= KEEP_RECENT_COUNT) {
      console.log('✅ No deployments need to be deleted');
      return;
    }

    // Keep the first N (most recent) deployments
    const deploymentsToDelete = allDeployments.slice(KEEP_RECENT_COUNT);
    
    console.log(`\n🗑️ Will delete ${deploymentsToDelete.length} deployments:`);
    console.log(`🏠 Will keep ${KEEP_RECENT_COUNT} most recent deployments\n`);

    let successCount = 0;
    let failCount = 0;

    console.log('🚀 Starting bulk deletion...\n');

    for (let i = 0; i < deploymentsToDelete.length; i++) {
      const url = deploymentsToDelete[i];
      
      try {
        process.stdout.write(`🔄 [${i + 1}/${deploymentsToDelete.length}] Deleting... `);
        execSync(`vercel rm "${url}" --yes`, { stdio: 'pipe' });
        process.stdout.write(`✅\n`);
        successCount++;
        
        // Add small delay to avoid rate limiting
        if (i % 5 === 0 && i > 0) {
          console.log(`   💤 Brief pause (processed ${i}/${deploymentsToDelete.length})`);
          await new Promise(resolve => setTimeout(resolve, 1000));
        } else {
          await new Promise(resolve => setTimeout(resolve, 300));
        }
        
      } catch (error) {
        process.stdout.write(`❌ Failed\n`);
        failCount++;
      }
    }

    console.log('\n🎉 FINAL CLEANUP SUMMARY:');
    console.log(`✅ Successfully deleted: ${successCount}`);
    console.log(`❌ Failed to delete: ${failCount}`);
    console.log(`🏠 Remaining deployments: ${KEEP_RECENT_COUNT}`);
    console.log(`\n📱 Check your Vercel dashboard: https://vercel.com/khoi-dangs-projects/email-automator-candidate-flow/deployments`);

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

bulkDeleteAll();