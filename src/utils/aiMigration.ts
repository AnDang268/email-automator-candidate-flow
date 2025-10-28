// @deprecated - Use LegacyConfigConsolidation instead
export class AIMigrationHelper {
  static async migrateLegacyConfig() {
    throw new Error('Deprecated - Use LegacyConfigConsolidation');
  }

  // Add the missing autoMigrate method to prevent errors
  static async autoMigrate() {
    console.log('⚠️ AIMigrationHelper.autoMigrate is deprecated - skipping');
    return { success: true, message: 'Migration skipped - deprecated' };
  }
}
