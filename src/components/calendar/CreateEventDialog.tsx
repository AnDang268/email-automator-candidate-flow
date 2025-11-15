/**
 * Create Event Dialog
 *
 * Dialog for creating and editing calendar events
 */

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { CalendarEventService, CalendarEvent } from '@/services/calendarEventService';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

interface CreateEventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEventCreated: (event: CalendarEvent) => void;
  initialEvent?: Partial<CalendarEvent>;
}

export default function CreateEventDialog({
  open,
  onOpenChange,
  onEventCreated,
  initialEvent,
}: CreateEventDialogProps) {
  const { toast } = useToast();

  // State
  const [loading, setLoading] = useState(false);
  const [eventTypes, setEventTypes] = useState<any[]>([]);
  const [meetingRooms, setMeetingRooms] = useState<any[]>([]);

  // Form state
  const [formData, setFormData] = useState<Partial<CalendarEvent>>({
    title: '',
    description: '',
    event_type: 'meeting',
    start_date: new Date().toISOString().split('T')[0],
    start_time: '09:00',
    end_date: new Date().toISOString().split('T')[0],
    end_time: '10:00',
    all_day: false,
    location: '',
    meeting_link: '',
    meeting_room_id: undefined,
  });

  // Load event types and meeting rooms
  useEffect(() => {
    loadData();
  }, []);

  // Initialize form with initial event data
  useEffect(() => {
    if (initialEvent && open) {
      setFormData({
        ...formData,
        ...initialEvent,
      });
    } else if (!open) {
      // Reset form when dialog closes
      setFormData({
        title: '',
        description: '',
        event_type: 'meeting',
        start_date: new Date().toISOString().split('T')[0],
        start_time: '09:00',
        end_date: new Date().toISOString().split('T')[0],
        end_time: '10:00',
        all_day: false,
        location: '',
        meeting_link: '',
        meeting_room_id: undefined,
      });
    }
  }, [initialEvent, open]);

  const loadData = async () => {
    const [types, rooms] = await Promise.all([
      CalendarEventService.getEventTypes(),
      CalendarEventService.getMeetingRooms(),
    ]);
    setEventTypes(types);
    setMeetingRooms(rooms);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate
      if (!formData.title || !formData.event_type) {
        toast({
          title: 'Lỗi',
          description: 'Vui lòng điền đầy đủ thông tin bắt buộc',
          variant: 'destructive',
        });
        return;
      }

      // Create event
      const result = await CalendarEventService.createEvent(formData as CalendarEvent);

      if (result.success && result.data) {
        onEventCreated(result.data);
        onOpenChange(false);
        toast({
          title: 'Thành công',
          description: 'Sự kiện đã được tạo',
        });
      } else {
        toast({
          title: 'Lỗi',
          description: result.error || 'Không thể tạo sự kiện',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error creating event:', error);
      toast({
        title: 'Lỗi',
        description: 'Đã xảy ra lỗi khi tạo sự kiện',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tạo sự kiện mới</DialogTitle>
          <DialogDescription>
            Tạo sự kiện trong lịch công ty. Sự kiện sẽ tự động đồng bộ với Google Calendar nếu đã kết nối.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">
              Tiêu đề <span className="text-red-500">*</span>
            </Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Ví dụ: Họp team, Phỏng vấn ứng viên..."
              required
            />
          </div>

          {/* Event Type */}
          <div className="space-y-2">
            <Label htmlFor="event_type">
              Loại sự kiện <span className="text-red-500">*</span>
            </Label>
            <Select
              value={formData.event_type}
              onValueChange={(value) => setFormData({ ...formData, event_type: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Chọn loại sự kiện" />
              </SelectTrigger>
              <SelectContent>
                {eventTypes.map((type) => (
                  <SelectItem key={type.id} value={type.code}>
                    {type.icon} {type.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Date and Time */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_date">Ngày bắt đầu</Label>
              <Input
                id="start_date"
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="start_time">Giờ bắt đầu</Label>
              <Input
                id="start_time"
                type="time"
                value={formData.start_time}
                onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                disabled={formData.all_day}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end_date">Ngày kết thúc</Label>
              <Input
                id="end_date"
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end_time">Giờ kết thúc</Label>
              <Input
                id="end_time"
                type="time"
                value={formData.end_time}
                onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                disabled={formData.all_day}
              />
            </div>
          </div>

          {/* All Day */}
          <div className="flex items-center space-x-2">
            <Switch
              id="all_day"
              checked={formData.all_day}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, all_day: checked })
              }
            />
            <Label htmlFor="all_day">Cả ngày</Label>
          </div>

          {/* Location */}
          <div className="space-y-2">
            <Label htmlFor="location">Địa điểm</Label>
            <Input
              id="location"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="Ví dụ: Phòng họp A, Zoom, v.v..."
            />
          </div>

          {/* Meeting Room */}
          <div className="space-y-2">
            <Label htmlFor="meeting_room">Phòng họp</Label>
            <Select
              value={formData.meeting_room_id || 'none'}
              onValueChange={(value) =>
                setFormData({ ...formData, meeting_room_id: value === 'none' ? undefined : value })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Không sử dụng phòng họp" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Không sử dụng phòng họp</SelectItem>
                {meetingRooms.map((room) => (
                  <SelectItem key={room.id} value={room.id}>
                    {room.name} (Sức chứa: {room.capacity})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Meeting Link */}
          <div className="space-y-2">
            <Label htmlFor="meeting_link">Link meeting (Zoom, Meet, etc.)</Label>
            <Input
              id="meeting_link"
              value={formData.meeting_link}
              onChange={(e) =>
                setFormData({ ...formData, meeting_link: e.target.value })
              }
              placeholder="https://zoom.us/j/..."
              type="url"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Mô tả</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="Nội dung chi tiết của sự kiện..."
              rows={4}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Tạo sự kiện
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
