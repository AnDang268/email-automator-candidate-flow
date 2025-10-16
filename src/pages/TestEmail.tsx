/**
 * 📧 Test Email Page
 *
 * Page để test template email system
 */

import React from 'react';
import TemplateEmailSender from '@/components/TemplateEmailSender';

export default function TestEmail() {
  return (
    <div className="min-h-screen bg-gray-50">
      <TemplateEmailSender />
    </div>
  );
}