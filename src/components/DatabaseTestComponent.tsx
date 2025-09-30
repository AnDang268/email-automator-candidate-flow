/**
 * Database Test Component - Check Config Tables
 */

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle, XCircle, Database, RefreshCw } from "lucide-react";

interface TableStatus {
  name: string;
  exists: boolean;
  rowCount: number;
  error?: string;
  sampleData?: any;
}

export const DatabaseTestComponent = () => {
  const [tableStatuses, setTableStatuses] = useState<TableStatus[]>([]);
  const [loading, setLoading] = useState(false);

  const configTables = [
    'contract_types',
    'contract_statuses',
    'departments',
    'payment_schedules',
    'currencies',
    'contract_alert_rules',
    'email_notification_configs',
    'google_sheets_configs',
    'calendar_configs'
  ];

  const checkTables = async () => {
    setLoading(true);
    console.log('🔍 Starting database table check...');

    const results: TableStatus[] = [];

    for (const tableName of configTables) {
      console.log(`📊 Checking table: ${tableName}`);

      try {
        const { data, error, count } = await supabase
          .from(tableName)
          .select('*', { count: 'exact' })
          .limit(1);

        if (error) {
          console.log(`❌ Table ${tableName}:`, error);
          results.push({
            name: tableName,
            exists: false,
            rowCount: 0,
            error: error.message
          });
        } else {
          console.log(`✅ Table ${tableName}: ${count} rows, sample:`, data);
          results.push({
            name: tableName,
            exists: true,
            rowCount: count || 0,
            sampleData: data?.[0]
          });
        }
      } catch (err) {
        console.log(`💥 Exception checking ${tableName}:`, err);
        results.push({
          name: tableName,
          exists: false,
          rowCount: 0,
          error: err instanceof Error ? err.message : 'Unknown error'
        });
      }
    }

    // Also check main contracts table
    try {
      const { data, error, count } = await supabase
        .from('contracts')
        .select('id, contract_number, contract_title', { count: 'exact' })
        .limit(1);

      if (!error) {
        console.log('✅ Main contracts table exists with', count, 'rows');
        results.push({
          name: 'contracts (main)',
          exists: true,
          rowCount: count || 0,
          sampleData: data?.[0]
        });
      } else {
        console.log('❌ Main contracts table error:', error);
        results.push({
          name: 'contracts (main)',
          exists: false,
          rowCount: 0,
          error: error.message
        });
      }
    } catch (err) {
      console.log('💥 Exception checking contracts table:', err);
      results.push({
        name: 'contracts (main)',
        exists: false,
        rowCount: 0,
        error: err instanceof Error ? err.message : 'Unknown error'
      });
    }

    setTableStatuses(results);
    setLoading(false);

    console.log('🎯 Database check complete!', results);
  };

  useEffect(() => {
    checkTables();
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Database Configuration Tables Status
        </CardTitle>
        <Button
          onClick={checkTables}
          disabled={loading}
          size="sm"
          variant="outline"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh Check
        </Button>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {tableStatuses.map((status) => (
            <div key={status.name} className="flex items-center justify-between p-3 border rounded">
              <div className="flex items-center gap-3">
                {status.exists ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-600" />
                )}
                <div>
                  <span className="font-medium">{status.name}</span>
                  {status.error && (
                    <div className="text-xs text-red-600 mt-1">{status.error}</div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={status.exists ? "default" : "destructive"}>
                  {status.exists ? `${status.rowCount} rows` : 'Missing'}
                </Badge>
                {status.exists && status.rowCount > 0 && (
                  <Badge variant="secondary">Has Data</Badge>
                )}
              </div>
            </div>
          ))}
        </div>

        {tableStatuses.length > 0 && (
          <div className="mt-4 p-3 bg-blue-50 rounded">
            <h4 className="font-medium text-blue-800 mb-2">Summary:</h4>
            <div className="text-sm text-blue-700">
              <p>• Total tables: {tableStatuses.length}</p>
              <p>• Existing: {tableStatuses.filter(t => t.exists).length}</p>
              <p>• Missing: {tableStatuses.filter(t => !t.exists).length}</p>
              <p>• With data: {tableStatuses.filter(t => t.exists && t.rowCount > 0).length}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};