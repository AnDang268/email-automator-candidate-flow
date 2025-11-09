import { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';

// Simple test component for checkbox logic
export default function TestCheckboxLogic() {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  
  const testItems = [
    { id: 1, name: 'Item 1', active: false },
    { id: 2, name: 'Item 2', active: true },
    { id: 3, name: 'Item 3', active: false },
  ];
  
  const handleToggle = (id: number, checked: boolean | string) => {
    console.log('Toggle called:', { id, checked, type: typeof checked });
    setSelected(prev => {
      const newSet = new Set(prev);
      if (checked === true) {
        newSet.add(id);
      } else {
        newSet.delete(id);
      }
      console.log('New selection:', Array.from(newSet));
      return newSet;
    });
  };
  
  const handleSelectAll = (checked: boolean | string) => {
    console.log('Select all called:', { checked, type: typeof checked });
    if (checked === true) {
      setSelected(new Set([1, 2, 3]));
    } else {
      setSelected(new Set());
    }
  };
  
  return (
    <div className="p-4 space-y-4">
      <h3 className="text-lg font-bold">Checkbox Logic Test</h3>
      
      <div className="flex items-center gap-2">
        <Checkbox
          checked={selected.size === testItems.length}
          onCheckedChange={handleSelectAll}
        />
        <span>Select All ({selected.size}/{testItems.length})</span>
      </div>
      
      <div className="space-y-2">
        {testItems.map(item => (
          <div key={item.id} className="flex items-center gap-2">
            <Checkbox
              checked={selected.has(item.id)}
              onCheckedChange={(checked) => handleToggle(item.id, checked)}
            />
            <span>{item.name} {item.active && '(Active)'}</span>
          </div>
        ))}
      </div>
      
      <div className="text-sm text-gray-600">
        Selected: {Array.from(selected).join(', ')}
      </div>
      
      <Button onClick={() => setSelected(new Set())}>
        Clear Selection
      </Button>
    </div>
  );
}