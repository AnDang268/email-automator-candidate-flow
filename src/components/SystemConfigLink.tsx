/**
 * 🔗 System Config Link Component
 * 
 * Component link nhỏ gọn để dẫn tới System Admin configuration
 * Thay thế các AIConfigTrigger buttons rải rác
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Settings, ArrowRight, Wrench, Mail, Brain } from 'lucide-react';

interface SystemConfigLinkProps {
  type?: 'button' | 'alert' | 'inline';
  variant?: 'default' | 'outline' | 'ghost' | 'link';
  size?: 'sm' | 'default' | 'lg';
  configType?: 'all' | 'email' | 'ai';
  showIcon?: boolean;
  text?: string;
  className?: string;
}

const SystemConfigLink: React.FC<SystemConfigLinkProps> = ({
  type = 'button',
  variant = 'outline', 
  size = 'default',
  configType = 'all',
  showIcon = true,
  text,
  className = ''
}) => {
  // Config type specific settings
  const configSettings = {
    all: {
      icon: Settings,
      defaultText: 'System Admin',
      path: '/system-admin',
      description: 'Cấu hình tập trung Email, AI, Database',
      color: 'text-blue-600'
    },
    email: {
      icon: Mail,
      defaultText: 'Cấu hình Email', 
      path: '/system-admin',
      description: 'Cấu hình SMTP và N8N cho gửi email',
      color: 'text-green-600'
    },
    ai: {
      icon: Brain,
      defaultText: 'Cấu hình AI',
      path: '/system-admin',
      description: 'Cấu hình Gemini AI cho Smart Composer',
      color: 'text-purple-600'
    }
  };

  const config = configSettings[configType];
  const Icon = config.icon;
  const displayText = text || config.defaultText;

  // Button type
  if (type === 'button') {
    return (
      <Button 
        variant={variant} 
        size={size} 
        asChild
        className={className}
      >
        <Link to={config.path} className="flex items-center gap-2">
          {showIcon && <Icon className="h-4 w-4" />}
          {displayText}
          <ArrowRight className="h-3 w-3 opacity-50" />
        </Link>
      </Button>
    );
  }

  // Alert type  
  if (type === 'alert') {
    return (
      <Alert className={className}>
        <Icon className="h-4 w-4" />
        <AlertDescription>
          <div className="flex items-center justify-between">
            <div>
              <strong>{displayText}:</strong> {config.description}
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to={config.path}>
                Cấu hình
                <ArrowRight className="h-3 w-3 ml-1" />
              </Link>
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  // Inline type
  return (
    <Link 
      to={config.path}
      className={`inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 hover:underline ${className}`}
    >
      {showIcon && <Icon className="h-3 w-3" />}
      {displayText}
      <ArrowRight className="h-3 w-3" />
    </Link>
  );
};

export default SystemConfigLink;