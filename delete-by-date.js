#!/usr/bin/env node

import { execSync } from 'child_process';

const CUTOFF_DATE = new Date('2025-07-31T23:59:59'); // 31/07/2025 cuối ngày

// Parse deployment age to actual date
function parseAgeToDate(ageText) {
  const now = new Date();
  
  if (ageText.includes('h')) {
    const hours = parseInt(ageText);
    return new Date(now.getTime() - hours * 60 * 60 * 1000);
  } else if (ageText.includes('d')) {
    const days = parseInt(ageText);
    return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  } else if (ageText.includes('m')) {
    const minutes = parseInt(ageText);
    return new Date(now.getTime() - minutes * 60 * 1000);
  }
  
  return now; // Default to now if can't parse
}

async function getDeploymentsByDate() {
  const deploymentsToDelete = [];
  let nextToken = null;
  let pageCount = 0;
  let totalFound = 0;

  console.log(`🗓️ Looking for deployments <= ${CUTOFF_DATE.toLocaleDateString('vi-VN')}`);

  while (pageCount < 50) { // Safety limit
    try {
      let command = 'vercel ls';
      if (nextToken) {
        command += ` --next ${nextToken}`;
      }

      console.log(`📋 Scanning page ${pageCount + 1}...`);
      const output = execSync(command, { encoding: 'utf8' });
      const lines = output.split('\n');
      
      let foundDeployments = false;
      let pageHasOldDeployments = false;
      
      // Parse each line for deployment info
      for (const line of lines) {
        // Match lines with Age, URL, Status, etc.
        // Pattern: "  11d     https://... ● Ready Production"
        const deploymentMatch = line.match(/\s*(\d+[dhm])\s+(https:\/\/email-automator-candidate-flow-[a-z0-9]+-khoi-dangs-projects\.vercel\.app)/);
        
        if (deploymentMatch) {
          const age = deploymentMatch[1];
          const url = deploymentMatch[2];
          const deploymentDate = parseAgeToDate(age);
          
          totalFound++;
          foundDeployments = true;
          
          console.log(`🔍 Found: ${age} ago -> ${deploymentDate.toLocaleDateString('vi-VN')} (${deploymentDate <= CUTOFF_DATE ? 'DELETE' : 'KEEP'})`);
          
          if (deploymentDate <= CUTOFF_DATE) {
            deploymentsToDelete.push({
              url: url,
              age: age,
              date: deploymentDate
            });
            pageHasOldDeployments = true;
          }
        }
      }

      // Look for next token
      const nextMatch = output.match(/> To display the next page, run `vercel ls --next (\d+)`/);
      if (nextMatch && foundDeployments) {
        nextToken = nextMatch[1];
        pageCount++;
        
        // If this page has no old deployments and we've found some already, we can stop
        if (!pageHasOldDeployments && deploymentsToDelete.length > 0) {
          console.log(`📊 No more old deployments found on page ${pageCount}, stopping search`);
          break;
        }
      } else {
        break;
      }

      await new Promise(resolve => setTimeout(resolve, 200));

    } catch (error) {
      console.log('📄 No more pages');
      break;
    }
  }

  console.log(`📊 Total deployments scanned: ${totalFound}`);
  console.log(`🎯 Deployments to delete: ${deploymentsToDelete.length}`);
  return deploymentsToDelete;
}

async function deleteByDate() {
  console.log('🧹 Delete Vercel Deployments by Date');
  console.log(`📅 Target: Delete all deployments <= ${CUTOFF_DATE.toLocaleDateString('vi-VN')}`);
  console.log('='.repeat(60));

  try {
    // Get deployments to delete
    const deploymentsToDelete = await getDeploymentsByDate();
    
    if (deploymentsToDelete.length === 0) {
      console.log('✅ No deployments found to delete');
      return;
    }

    console.log(`\n🗑️ Found ${deploymentsToDelete.length} deployments to delete:`);
    deploymentsToDelete.forEach((dep, index) => {
      console.log(`${index + 1}. ${dep.url} (${dep.age} ago - ${dep.date.toLocaleDateString('vi-VN')})`);
    });

    console.log(`\n🚀 Starting deletion process...`);
    
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < deploymentsToDelete.length; i++) {
      const deployment = deploymentsToDelete[i];
      
      try {
        process.stdout.write(`🔄 [${i + 1}/${deploymentsToDelete.length}] ${deployment.age} ago... `);
        execSync(`vercel rm "${deployment.url}" --yes`, { stdio: 'pipe' });
        process.stdout.write(`✅\n`);
        successCount++;
        
        // Rate limiting
        if (i % 5 === 0 && i > 0) {
          console.log(`   💤 Brief pause (${i}/${deploymentsToDelete.length} processed)`);
          await new Promise(resolve => setTimeout(resolve, 1000));
        } else {
          await new Promise(resolve => setTimeout(resolve, 300));
        }
        
      } catch (error) {
        process.stdout.write(`❌\n`);
        failCount++;
      }
    }

    console.log('\n🎉 CLEANUP COMPLETE!');
    console.log(`✅ Successfully deleted: ${successCount}`);
    console.log(`❌ Failed to delete: ${failCount}`);
    console.log(`📅 Cutoff date was: ${CUTOFF_DATE.toLocaleDateString('vi-VN')}`);

    // Show remaining deployments
    console.log('\n📋 Checking remaining deployments...');
    try {
      const remainingOutput = execSync('vercel ls', { encoding: 'utf8' });
      const remainingLines = remainingOutput.split('\n');
      let remainingCount = 0;
      
      for (const line of remainingLines) {
        if (line.includes('https://email-automator-candidate-flow-') && line.includes('vercel.app')) {
          remainingCount++;
        }
      }
      
      console.log(`🏠 Remaining deployments: ${remainingCount}`);
    } catch (error) {
      console.log('Could not count remaining deployments');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

deleteByDate();