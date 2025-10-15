/**
 * Auto Migration Hook
 * Tự động migrate config khi app khởi động
 */

import { useEffect, useState } from 'react';
import { AIConfigService } from '@/services/aiConfigService';

export function useAutoMigration() {
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationComplete, setMigrationComplete] = useState(false);

  useEffect(() => {
    const runMigration = async () => {
      // Check if already migrated (using localStorage to avoid repeated checks)
      const migrationFlag = localStorage.getItem('ai_config_migrated');
      if (migrationFlag === 'true') {
        setMigrationComplete(true);
        return;
      }

      setIsMigrating(true);
      try {
        const migrated = await AIConfigService.autoMigrateToProviderSystem();
        
        if (migrated) {
          console.log('✅ Auto-migration completed');
          localStorage.setItem('ai_config_migrated', 'true');
        }
        
        setMigrationComplete(true);
      } catch (error) {
        console.error('❌ Auto-migration failed:', error);
        setMigrationComplete(true); // Continue anyway
      } finally {
        setIsMigrating(false);
      }
    };

    runMigration();
  }, []);

  return { isMigrating, migrationComplete };
}
