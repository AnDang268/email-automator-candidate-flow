/**
 * 📊 Wiki Analytics Dashboard
 * 
 * Admin-only analytics for Wiki posts:
 * - View statistics (total, unique users, device breakdown)
 * - User tracking (who viewed, when, from where)
 * - Device and browser analytics
 * - IP tracking for anonymous users
 */

import { useState, useEffect } from 'react';
import { wikiPostViewsService, WikiPostAnalytics, WikiPostViewDetail } from '@/services/wikiPostViewsService';
import { wikiPortalService, WikiAcknowledgmentDetail } from '@/services/wikiPortalService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  BarChart3,
  Users,
  Eye,
  Smartphone,
  Monitor,
  Tablet,
  Globe,
  CheckCircle,
  User,
  Calendar,
    </div>
  );
}
