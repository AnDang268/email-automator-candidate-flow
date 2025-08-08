#!/usr/bin/env node

import { execSync } from 'child_process';

async function finalDeleteOld() {
  console.log('🧹 Final Delete Old Deployments');
  console.log('🎯 Target: Delete deployments 4+ days old (4d, 11d, 12d, etc.)');
  console.log('='.repeat(60));

  // Extract all deployments with ages from the detailed output
  const urlsToDelete = [];
  
  // Manually specify the old deployments we can see
  const oldDeployments = [
    'https://email-automator-candidate-flow-p4st91bt8-khoi-dangs-projects.vercel.app', // 4d
    'https://email-automator-candidate-flow-36fnq31f1-khoi-dangs-projects.vercel.app', // 4d
    'https://email-automator-candidate-flow-6ba4ce9fo-khoi-dangs-projects.vercel.app', // 11d
    'https://email-automator-candidate-flow-kxg7d4607-khoi-dangs-projects.vercel.app', // 11d
    'https://email-automator-candidate-flow-aur8hjhcf-khoi-dangs-projects.vercel.app', // 11d
    'https://email-automator-candidate-flow-7cgequ2se-khoi-dangs-projects.vercel.app', // 12d
    'https://email-automator-candidate-flow-3l6ltyjrz-khoi-dangs-projects.vercel.app', // 12d
    'https://email-automator-candidate-flow-8sw5dpt5y-khoi-dangs-projects.vercel.app', // 12d
    'https://email-automator-candidate-flow-orvp0oidr-khoi-dangs-projects.vercel.app', // 12d
    'https://email-automator-candidate-flow-xwijuqstv-khoi-dangs-projects.vercel.app', // 12d
    'https://email-automator-candidate-flow-n439enm9y-khoi-dangs-projects.vercel.app', // 12d
    'https://email-automator-candidate-flow-6htetrq5h-khoi-dangs-projects.vercel.app', // 12d
    'https://email-automator-candidate-flow-hgkvoefrk-khoi-dangs-projects.vercel.app', // 12d
    'https://email-automator-candidate-flow-e438rzlrt-khoi-dangs-projects.vercel.app', // 12d
    'https://email-automator-candidate-flow-5f1ymdgqd-khoi-dangs-projects.vercel.app', // 12d
    'https://email-automator-candidate-flow-7nqe1pmxa-khoi-dangs-projects.vercel.app', // 12d
    'https://email-automator-candidate-flow-9x3k26cof-khoi-dangs-projects.vercel.app'  // 12d
  ];

  console.log(`🎯 Found ${oldDeployments.length} old deployments to delete`);
  console.log('📋 Will delete the following:');
  
  oldDeployments.forEach((url, index) => {
    console.log(`${index + 1}. ${url}`);
  });

  console.log('\n🚀 Starting deletion process...\n');

  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < oldDeployments.length; i++) {
    const url = oldDeployments[i];
    
    try {
      process.stdout.write(`🔄 [${i + 1}/${oldDeployments.length}] Deleting... `);
      execSync(`vercel rm "${url}" --yes`, { stdio: 'pipe' });
      process.stdout.write(`✅\n`);
      successCount++;
      
      // Rate limiting
      if (i % 3 === 0 && i > 0) {
        console.log(`   💤 Pause (${i}/${oldDeployments.length} processed)`);
        await new Promise(resolve => setTimeout(resolve, 1000));
      } else {
        await new Promise(resolve => setTimeout(resolve, 300));
      }
      
    } catch (error) {
      process.stdout.write(`❌\n`);
      failCount++;
    }
  }

  console.log('\n🎉 OLD DEPLOYMENTS DELETION COMPLETE!');
  console.log(`✅ Successfully deleted: ${successCount}`);
  console.log(`❌ Failed to delete: ${failCount}`);
  
  // Check remaining deployments
  console.log('\n📊 Checking remaining deployments...');
  try {
    execSync('vercel ls', { stdio: 'inherit' });
  } catch (error) {
    console.log('Could not display remaining deployments');
  }
}

finalDeleteOld();