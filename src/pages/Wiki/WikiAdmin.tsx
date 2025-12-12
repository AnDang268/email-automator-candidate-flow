/**
 * 🔧 Wiki Admin Panel - Protected Access
 * 
 * Admin interface for managing company wiki posts
 * - Create/Edit/Delete posts
 * - Upload PDFs and cover images
 * - Manage categories and tags
 * - Set publication status
 */

import { useState, useEffect } from 'react';
import { wikiPortalService, WikiPost, WikiCategory, CreateWikiPostInput } from '@/services/wikiPortalService';
import { wikiPostViewsService } from '@/services/wikiPostViewsService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Plus,
  Edit,
  Trash2,
  Upload,
  FileText,
  Image as ImageIcon,
  Eye,
  EyeOff,
  Save,
  X,
  AlertCircle
} from 'lucide-react';
import { PageLoading } from '@/components/ui/loading-states';
import { useToast } from '@/hooks/use-toast';
import { RichTextEditor } from '@/components/RichTextEditor';
const COMMON_EMOJIS = [
  '📄', '📝', '📋', '📌', '📍', '📎', '🔖', '📚', '📖', '📗', '📘', '📙',
  '📕', '📒', '📓', '📔', '📰', '🗞️', '📑', '🔐', '🔒', '🔓', '🔑',
  '✅', '❌', '⚠️', '🔔', '🔕', '⭐', '💡', '🎯', '🏆', '🎓',
  '💼', '📊', '📈', '📉', '💰', '💳', '🏢', '🏭', '🏗️', '🛠️',
  '⚙️', '🔧', '🔨', '🖥️', '💻', '⌨️', '🖨️', '📱', '☎️', '📞',
  '👤', '👥', '👨‍💼', '👩‍💼', '🤝', '✍️', '📝', '🗓️', '📅', '⏰'
];

const CATEGORY_LABELS: Record<WikiCategory, string> = {
  policy: 'Chính sách',
  regulation: 'Quy định',
  announcement: 'Thông báo',
  guide: 'Hướng dẫn',
  benefit: 'Phúc lợi',
  handbook: 'Sổ tay',
  faq: 'Câu hỏi thường gặp',
  general: 'Chung'
};

interface FormData {
  title: string;
  summary: string;
  content: string; // Simple HTML content
  category: WikiCategory;
  icon_emoji: string;
  tags: string[];
  is_public: boolean;
  is_featured: boolean;
  is_important: boolean;
  require_acknowledge: boolean;
  effective_date: string;
  expiry_date: string;
}

const INITIAL_FORM_DATA: FormData = {
  title: '',
  summary: '',
  content: '',
  category: 'general',
  icon_emoji: '📄',
  tags: [],
  is_public: false,
  is_featured: false,
  is_important: false,
  require_acknowledge: false,
  effective_date: '',
  expiry_date: ''
};

export default function WikiAdmin() {
  const { toast } = useToast();

  const [posts, setPosts] = useState<WikiPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<WikiPost | null>(null);
  const [formData, setFormData] = useState<FormData>(INITIAL_FORM_DATA);
  const [tagInput, setTagInput] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [postToDelete, setPostToDelete] = useState<WikiPost | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadPosts();
  }, []);

  const loadPosts = async () => {
    setLoading(true);
    setError(null);

    // Admin should see ALL posts (including drafts)
    const result = await wikiPortalService.getAllPosts(100);

    if (result.success && result.data) {
      setPosts(result.data);
    } else {
      setError(result.error || 'Không thể tải danh sách tài liệu');
    }

    setLoading(false);
  };

  const handleOpenDialog = (post?: WikiPost) => {
    if (post) {
      setEditingPost(post);
      setFormData({
        title: post.title,
        summary: post.summary || '',
        content: typeof post.content === 'string' ? post.content : JSON.stringify(post.content),
        category: post.category,
        icon_emoji: post.icon_emoji || '📄',
        tags: post.tags || [],
        is_public: post.is_public,
        is_featured: post.is_featured,
        is_important: post.is_important,
        require_acknowledge: post.require_acknowledge,
        effective_date: post.effective_date || '',
        expiry_date: post.expiry_date || ''
      });
    } else {
      setEditingPost(null);
      setFormData(INITIAL_FORM_DATA);
    }
    setPdfFile(null);
    setCoverImageFile(null);
    setAttachmentFiles([]);
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingPost(null);
    setFormData(INITIAL_FORM_DATA);
    setPdfFile(null);
    setCoverImageFile(null);
    setAttachmentFiles([]);
  };

  const handleSave = async () => {
    // Validation
    if (!formData.title.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập tiêu đề",
        variant: "destructive"
      });
      return;
    }

    setSaving(true);

    try {
      // Upload PDF if selected
      let pdfUrl = editingPost?.pdf_url;
      if (pdfFile) {
        const uploadResult = await wikiPortalService.uploadPDF(pdfFile, editingPost?.id);
        if (uploadResult.success && uploadResult.data) {
          pdfUrl = uploadResult.data.url;
        } else {
          toast({
            title: "Lỗi upload PDF",
            description: uploadResult.error,
            variant: "destructive"
          });
          setSaving(false);
          return;
        }
      }

      // Upload cover image if selected
      let coverImageUrl = editingPost?.cover_image_url;
      if (coverImageFile) {
        const uploadResult = await wikiPortalService.uploadCoverImage(coverImageFile, editingPost?.id);
        if (uploadResult.success && uploadResult.data) {
          coverImageUrl = uploadResult.data.url;
        } else {
          toast({
            title: "Lỗi upload ảnh bìa",
            description: uploadResult.error,
            variant: "destructive"
          });
          setSaving(false);
          return;
        }
      }

      // Upload attachments if selected
      let attachmentUrls = editingPost?.attachment_urls || [];
      let attachmentPaths = editingPost?.attachment_paths || [];
      if (attachmentFiles.length > 0) {
        const uploadResult = await wikiPortalService.uploadAttachments(attachmentFiles, editingPost?.id);
        if (uploadResult.success && uploadResult.data) {
          attachmentUrls = [...attachmentUrls, ...uploadResult.data.urls];
          attachmentPaths = [...attachmentPaths, ...uploadResult.data.paths];
        } else {
          toast({
            title: "Lỗi upload file đính kèm",
            description: uploadResult.error,
            variant: "destructive"
          });
          // Continue anyway - attachments are optional
        }
      }

      // Prepare post data
      const postData: CreateWikiPostInput = {
        title: formData.title,
        summary: formData.summary || undefined,
        content: { html: formData.content }, // Store as JSONB
        category: formData.category,
        icon_emoji: formData.icon_emoji,
        tags: formData.tags.length > 0 ? formData.tags : undefined,
        is_public: formData.is_public,
        is_featured: formData.is_featured,
        is_important: formData.is_important,
        require_acknowledge: formData.require_acknowledge,
        effective_date: formData.effective_date || undefined,
        expiry_date: formData.expiry_date || undefined,
        pdf_url: pdfUrl,
        cover_image_url: coverImageUrl,
        attachment_urls: attachmentUrls.length > 0 ? attachmentUrls : undefined,
        attachment_paths: attachmentPaths.length > 0 ? attachmentPaths : undefined,
        published_at: formData.is_public ? new Date().toISOString() : undefined
      };

      // Create or update
      let result;
      if (editingPost) {
        result = await wikiPortalService.updatePost(editingPost.id, postData);
      } else {
        result = await wikiPortalService.createPost(postData);
      }

      if (result.success) {
        toast({
          title: "Thành công",
          description: editingPost ? "Đã cập nhật tài liệu" : "Đã tạo tài liệu mới"
        });
        handleCloseDialog();
        loadPosts();
      } else {
        toast({
          title: "Lỗi",
          description: result.error,
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Có lỗi xảy ra",
        variant: "destructive"
      });
    }

    setSaving(false);
  };

  const handleDelete = async () => {
    if (!postToDelete) return;

    setDeleting(true);

    const result = await wikiPortalService.deletePost(postToDelete.id);

    if (result.success) {
      toast({
        title: "Đã xóa",
        description: "Tài liệu đã được xóa"
      });
      setDeleteDialogOpen(false);
      setPostToDelete(null);
      loadPosts();
    } else {
      toast({
        title: "Lỗi",
        description: result.error,
        variant: "destructive"
      });
    }

    setDeleting(false);
  };

  const handleAddTag = () => {
    const tag = tagInput.trim();
    if (tag && !formData.tags.includes(tag)) {
      setFormData({
        ...formData,
        tags: [...formData.tags, tag]
      });
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter(t => t !== tag)
    });
  };

  const handleEmojiSelect = (emoji: string) => {
    setFormData({
      ...formData,
      icon_emoji: emoji
    });
    setShowEmojiPicker(false);
  };

  const handleClearViewHistory = async () => {
    if (!confirm('Xóa toàn bộ lịch sử đã xem của tất cả người dùng?')) {
      return;
    }

    const result = await wikiPostViewsService.clearViewHistory();
    if (result.success) {
      toast({
        title: "Đã xóa lịch sử",
        description: "Tất cả người dùng sẽ thấy bài viết là mới"
      });
    } else {
      toast({
        title: "Lỗi",
        description: result.error || "Không thể xóa lịch sử",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return <PageLoading message="Đang tải..." />;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Quản lý Wiki Công ty</h1>
          <p className="text-gray-600 mt-1">Tạo và chỉnh sửa tài liệu, chính sách, quy định</p>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleClearViewHistory}>
            <Trash2 className="h-4 w-4 mr-2" />
            Xóa lịch sử đã xem
          </Button>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4 mr-2" />
            Tạo tài liệu mới
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Posts Table */}
      <Card>
        <CardHeader>
          <CardTitle>Danh sách tài liệu ({posts.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {posts.map(post => (
              <div
                key={post.id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="text-2xl">{post.icon_emoji || '📄'}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold truncate">{post.title}</h3>
                      {post.is_public ? (
                        <Badge variant="outline" className="bg-green-50">
                          <Eye className="h-3 w-3 mr-1" />
                          Public
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-gray-50">
                          <EyeOff className="h-3 w-3 mr-1" />
                          Draft
                        </Badge>
                      )}
                      {post.is_featured && <Badge variant="secondary">⭐ Nổi bật</Badge>}
                      {post.is_important && <Badge variant="destructive">⚠️ Quan trọng</Badge>}
                    </div>
                    <p className="text-sm text-gray-600">{CATEGORY_LABELS[post.category]}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleOpenDialog(post)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPostToDelete(post);
                      setDeleteDialogOpen(true);
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              </div>
            ))}

            {posts.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <FileText className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                <p>Chưa có tài liệu nào</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-6xl w-[95vw] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingPost ? 'Chỉnh sửa tài liệu' : 'Tạo tài liệu mới'}
            </DialogTitle>
            <DialogDescription>
              Điền thông tin tài liệu bên dưới
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Title & Icon */}
            <div className="grid grid-cols-[auto_1fr] gap-4">
              <div>
                <Label>Icon</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="text-3xl h-auto p-3"
                    onClick={() => setShowEmojiPicker(true)}
                  >
                    {formData.icon_emoji}
                  </Button>
                  <Input
                    type="text"
                    value={formData.icon_emoji}
                    onChange={(e) => setFormData({ ...formData, icon_emoji: e.target.value || '📄' })}
                    placeholder="Hoặc nhập emoji"
                    className="w-32 text-2xl text-center"
                    maxLength={2}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="title">Tiêu đề *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Nhập tiêu đề tài liệu"
                />
              </div>
            </div>

            {/* Summary */}
            <div>
              <Label htmlFor="summary">Tóm tắt</Label>
              <Textarea
                id="summary"
                value={formData.summary}
                onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                placeholder="Tóm tắt ngắn gọn về tài liệu"
                rows={2}
              />
            </div>

            {/* Category */}
            <div>
              <Label htmlFor="category">Danh mục *</Label>
              <Select
                value={formData.category}
                onValueChange={(value: WikiCategory) => setFormData({ ...formData, category: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(CATEGORY_LABELS) as WikiCategory[]).map(category => (
                    <SelectItem key={category} value={category}>
                      {CATEGORY_LABELS[category]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Content */}
            <div>
              <Label htmlFor="content">Nội dung *</Label>
              <RichTextEditor
                content={formData.content}
                onChange={(html) => setFormData({ ...formData, content: html })}
                placeholder="Nhập nội dung tài liệu..."
                minHeight="500px"
              />
              <p className="text-xs text-gray-500 mt-1">
                Sử dụng thanh công cụ để định dạng văn bản, chèn hình ảnh, link. Click biểu tượng HTML để xem/chỉnh mã nguồn.
              </p>
            </div>

            {/* Tags */}
            <div>
              <Label>Tags</Label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
                  placeholder="Nhập tag và Enter"
                />
                <Button type="button" onClick={handleAddTag}>Thêm</Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.tags.map(tag => (
                  <Badge key={tag} variant="secondary" className="gap-1">
                    {tag}
                    <X
                      className="h-3 w-3 cursor-pointer"
                      onClick={() => handleRemoveTag(tag)}
                    />
                  </Badge>
                ))}
              </div>
            </div>

            {/* File Uploads */}
            <Separator />
            
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="pdf">Tài liệu PDF</Label>
                <Input
                  id="pdf"
                  type="file"
                  accept=".pdf"
                  onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                />
                {editingPost?.pdf_url && !pdfFile && (
                  <p className="text-xs text-gray-500 mt-1">
                    Đã có PDF (thay thế bằng cách chọn file mới)
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="coverImage">Ảnh bìa</Label>
                <Input
                  id="coverImage"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setCoverImageFile(e.target.files?.[0] || null)}
                />
                {editingPost?.cover_image_url && !coverImageFile && (
                  <p className="text-xs text-gray-500 mt-1">
                    Đã có ảnh bìa (thay thế bằng cách chọn file mới)
                  </p>
                )}
              </div>

              {/* Attachments */}
              <div>
                <Label htmlFor="attachments">File đính kèm (Excel, Word, v.v.)</Label>
                <Input
                  id="attachments"
                  type="file"
                  multiple
                  accept=".xlsx,.xls,.csv,.doc,.docx,.pdf,.zip,.rar"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    setAttachmentFiles(files);
                  }}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Có thể chọn nhiều file (Excel, Word, PDF, ZIP, v.v.)
                </p>
                {attachmentFiles.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {attachmentFiles.map((file, index) => (
                      <p key={index} className="text-xs text-gray-600">
                        ✓ {file.name} ({(file.size / 1024).toFixed(1)} KB)
                      </p>
                    ))}
                  </div>
                )}
                {editingPost?.attachment_urls && editingPost.attachment_urls.length > 0 && attachmentFiles.length === 0 && (
                  <div className="mt-2 space-y-1">
                    <p className="text-xs font-medium text-gray-700">File hiện tại:</p>
                    {editingPost.attachment_urls.map((url, index) => (
                      <p key={index} className="text-xs text-gray-600">
                        • {url.split('/').pop()}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Dates */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="effectiveDate">Ngày có hiệu lực</Label>
                <Input
                  id="effectiveDate"
                  type="date"
                  value={formData.effective_date}
                  onChange={(e) => setFormData({ ...formData, effective_date: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="expiryDate">Ngày hết hạn</Label>
                <Input
                  id="expiryDate"
                  type="date"
                  value={formData.expiry_date}
                  onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                />
              </div>
            </div>

            {/* Toggles */}
            <Separator />
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="isPublic">Công khai (hiển thị cho tất cả mọi người)</Label>
                <Switch
                  id="isPublic"
                  checked={formData.is_public}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_public: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="isFeatured">Nổi bật (hiển thị ở đầu danh sách)</Label>
                <Switch
                  id="isFeatured"
                  checked={formData.is_featured}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_featured: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="isImportant">Quan trọng (yêu cầu đọc kỹ)</Label>
                <Switch
                  id="isImportant"
                  checked={formData.is_important}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_important: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="requiresAck">Yêu cầu xác nhận đã đọc</Label>
                <Switch
                  id="requiresAck"
                  checked={formData.require_acknowledge}
                  onCheckedChange={(checked) => setFormData({ ...formData, require_acknowledge: checked })}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={handleCloseDialog}>
              Hủy
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Đang lưu...' : 'Lưu'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xác nhận xóa</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn xóa tài liệu <strong>{postToDelete?.title}</strong>?
              Hành động này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Hủy
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Đang xóa...' : 'Xóa'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Emoji Picker Dialog */}
      <Dialog open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Chọn Icon</DialogTitle>
            <DialogDescription>
              Chọn emoji phù hợp cho tài liệu của bạn
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-8 gap-2 max-h-96 overflow-y-auto p-4">
            {COMMON_EMOJIS.map((emoji) => (
              <Button
                key={emoji}
                type="button"
                variant="outline"
                className="text-2xl h-12 w-12 p-0 hover:bg-primary hover:text-primary-foreground"
                onClick={() => handleEmojiSelect(emoji)}
              >
                {emoji}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
