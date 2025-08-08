#!/usr/bin/env node

import { execSync } from 'child_process';

// Xóa tất cả deployments cũ hơn 7 ngày (tất cả deployments có "d" trong age)
async function deleteOldDeployments() {
  console.log('🧹 Delete Old Vercel Deployments');
  console.log('🎯 Target: Delete all deployments older than 1 week (marked with "d")');
  console.log('='.repeat(60));

  const deploymentsToDelete = [];
  let nextToken = null;
  let pageCount = 0;

  // Collect all old deployments
  while (pageCount < 20) {
    try {
      let command = 'vercel ls';
      if (nextToken) {
        command += ` --next ${nextToken}`;
      }

      console.log(`📋 Scanning page ${pageCount + 1}...`);
      const output = execSync(command, { encoding: 'utf8' });
      const lines = output.split('\n');
      
      let foundDeployments = false;
      
      for (const line of lines) {
        // Look for lines with days ("d") and extract URL
        if (line.includes('d ') && line.includes('https://email-automator-candidate-flow-')) {
          const urlMatch = line.match(/(https:\/\/email-automator-candidate-flow-[a-z0-9]+-khoi-dangs-projects\.vercel\.app)/);
          const ageMatch = line.match(/(\d+d)/);
          
          if (urlMatch && ageMatch) {
            deploymentsToDelete.push({
              url: urlMatch[1],
              age: ageMatch[1]
            });
            foundDeployments = true;
            console.log(`🎯 Found old deployment: ${ageMatch[1]} - ${urlMatch[1]}`);
          }
        }
      }

      // Look for next page
      const nextMatch = output.match(/> To display the next page, run `vercel ls --next (\d+)`/);
      if (nextMatch && foundDeployments) {
        nextToken = nextMatch[1];
        pageCount++;
      } else {
        break;
      }

      await new Promise(resolve => setTimeout(resolve, 200));

    } catch (error) {
      console.log('📄 No more pages');
      break;
    }
  }

  if (deploymentsToDelete.length === 0) {
    console.log('✅ No old deployments found');
    return;
  }

  console.log(`\n🗑️ Found ${deploymentsToDelete.length} old deployments to delete:`);
  deploymentsToDelete.forEach((dep, index) => {
    console.log(`${index + 1}. ${dep.age} old - ${dep.url}`);
  });

  console.log(`\n🚀 Starting deletion process...`);
  
  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < deploymentsToDelete.length; i++) {
    const deployment = deploymentsToDelete[i];
    
    try {
      process.stdout.write(`🔄 [${i + 1}/${deploymentsToDelete.length}] Deleting ${deployment.age} old deployment... `);
      execSync(`vercel rm "${deployment.url}" --yes`, { stdio: 'pipe' });
      process.stdout.write(`✅\n`);
      successCount++;
      
      // Rate limiting
      if (i % 3 === 0 && i > 0) {
        console.log(`   💤 Brief pause (${i}/${deploymentsToDelete.length} processed)`);
        await new Promise(resolve => setTimeout(resolve, 800));
      } else {
        await new Promise(resolve => setTimeout(resolve, 400));
      }
      
    } catch (error) {
      process.stdout.write(`❌\n`);
      failCount++;
    }
  }

  console.log('\n🎉 OLD DEPLOYMENTS CLEANUP COMPLETE!');
  console.log(`✅ Successfully deleted: ${successCount}`);
  console.log(`❌ Failed to delete: ${failCount}`);

  // Show final status
  console.log('\n📊 Final status:');
  try {
    const finalOutput = execSync('vercel ls', { encoding: 'utf8' });
    const finalLines = finalOutput.split('\n');
    let remainingCount = 0;
    let oldCount = 0;
    
    for (const line of finalLines) {
      if (line.includes('https://email-automator-candidate-flow-')) {
        remainingCount++;
        if (line.includes('d ')) {
          oldCount++;
        }
      }
    }
    
    console.log(`🏠 Total remaining deployments: ${remainingCount}`);
    console.log(`⏰ Old deployments remaining: ${oldCount}`);
    
  } catch (error) {
    console.log('Could not get final status');
  }
}

deleteOldDeployments();