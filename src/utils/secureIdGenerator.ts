/**
 * Secure ID Generator Utility
 * Provides cryptographically secure random ID generation
 */

export class SecureIdGenerator {
  /**
   * Generate a cryptographically secure random string
   */
  private static generateSecureRandomString(length: number = 9): string {
    const array = new Uint8Array(Math.ceil((length * 3) / 4));
    crypto.getRandomValues(array);
    return btoa(String.fromCharCode(...array))
      .replace(/[+/]/g, "")
      .slice(0, length);
  }

  /**
   * Generate secure ID with timestamp prefix
   */
  static generateId(prefix: string = "id"): string {
    return `${prefix}_${Date.now()}_${this.generateSecureRandomString(9)}`;
  }

  /**
   * Generate secure extraction ID
   */
  static generateExtractionId(): string {
    return this.generateId("extract");
  }

  /**
   * Generate secure AI provider ID
   */
  static generateAIId(): string {
    return this.generateId("ai");
  }

  /**
   * Generate secure import ID
   */
  static generateImportId(): string {
    return this.generateId("import");
  }

  /**
   * Generate secure token
   */
  static generateSecureToken(length: number = 32): string {
    const array = new Uint8Array(length);
    crypto.getRandomValues(array);
    return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join(
      "",
    );
  }

  /**
   * Generate secure 6-digit code
   */
  static generateSecureCode(): string {
    const array = new Uint8Array(4);
    crypto.getRandomValues(array);
    const randomNum = Array.from(array).reduce((acc, byte) => acc + byte, 0);
    return (100000 + (randomNum % 900000)).toString();
  }
}
