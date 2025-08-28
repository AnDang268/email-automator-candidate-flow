/**
 * 🧠 AI Config Trigger Component
 * 
 * Reusable component để trigger AI Configuration dialog từ bất kỳ đâu
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Brain, Settings } from 'lucide-react';
import { AIConfigDialog } from '@/components/AIConfigDialog';
import { AIConfigService } from '@/services/aiConfigService';
import { cn } from '@/lib/utils';

interface AIConfigTriggerProps {
  variant?: 'default' | 'outline' | 'ghost' | 'link' | 'destructive' | 'secondary';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  className?: string;
  showBadge?: boolean;
  badgePosition?: 'right' | 'top';
  children?: React.ReactNode;
  onConfigChange?: (isAvailable: boolean) => void;
}

export const AIConfigTrigger = ({
  variant = 'outline',
  size = 'sm',
  className,
  showBadge = true,
  badgePosition = 'right',
  children,
  onConfigChange
}: AIConfigTriggerProps) => {
  const [open, setOpen] = useState(false);
  const [isAIAvailable, setIsAIAvailable] = useState(AIConfigService.isAIAvailable());

  const handleConfigChange = (newOpen: boolean) => {
    setOpen(newOpen);
    
    // Check AI status when dialog closes
    if (!newOpen) {
      const available = AIConfigService.isAIAvailable();
      setIsAIAvailable(available);
      onConfigChange?.(available);
    }
  };

  const trigger = children || (
    <Button variant={variant} size={size} className={cn("gap-2", className)}>
      <Brain className="h-4 w-4" />
      AI Config
      {showBadge && badgePosition === 'right' && (
        <Badge 
          variant={isAIAvailable ? "default" : "secondary"} 
          className="ml-1 px-1.5 py-0 text-xs"
        >
          {isAIAvailable ? "ON" : "OFF"}
        </Badge>
      )}
    </Button>
  );

  return (
    <>
      <div 
        className={cn("relative", badgePosition === 'top' && "inline-block")}
        onClick={() => setOpen(true)}
      >
        {showBadge && badgePosition === 'top' && (
          <Badge 
            variant={isAIAvailable ? "default" : "secondary"}
            className="absolute -top-2 -right-2 px-1.5 py-0 text-xs z-10"
          >
            {isAIAvailable ? "AI" : "OFF"}
          </Badge>
        )}
        {trigger}
      </div>

      <AIConfigDialog
        open={open}
        onOpenChange={handleConfigChange}
      />
    </>
  );
};